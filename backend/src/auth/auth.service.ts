import prisma from '../config/prisma';
import { hashPassword, comparePassword } from '../utils/password.utils';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.utils';
import { AppError } from '../utils/errors';
import { GlobalRole, RegisterBody, SafeUser } from '../types/auth.types';

//Helpers

/** Strip sensitive fields before returning user data to the client. */
function toSafeUser(user: {
  id: string;
  name: string;
  email: string;
  role: GlobalRole;
  avatarUrl: string | null;
  createdAt: Date;
}): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
  };
}

//Register

export async function registerUser(body: RegisterBody): Promise<SafeUser> {
  const { name, email, password } = body;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'Email already in use');
  }

  const passwordHash = await hashPassword(password);

  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: 'USER',},
  });

  return toSafeUser(user);
}

//Login

export async function loginUser(
  email: string,
  password: string,
): Promise<{ accessToken: string; refreshToken: string; user: SafeUser }> {
  const user = await prisma.user.findUnique({ where: { email } });

  // Use a consistent error message to prevent user enumeration
  const INVALID = 'Invalid email or password';
  if (!user) throw new AppError(401, INVALID);

  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) throw new AppError(401, INVALID);

  const payload = { userId: user.id, email: user.email, role: user.role as GlobalRole };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

  // Persist the refresh token (hashed so a DB leak can't be replayed)
  const hashedRefresh = await hashPassword(refreshToken);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashedRefresh,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken, refreshToken, user: toSafeUser(user) };
}

// ─── Refresh ──────────────────────────────────────────────────────────────────

export async function refreshSession(
  incomingRefreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  // 1. Verify signature and expiry
  let payload;
  try {
    payload = verifyRefreshToken(incomingRefreshToken);
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token');
  }

  // 2. Find all non-expired tokens for this user and check one matches
  const storedTokens = await prisma.refreshToken.findMany({
    where: {
      userId: payload.userId,
      expiresAt: { gt: new Date() },
    },
  });

  let matchedToken: (typeof storedTokens)[0] | null = null;
  for (const stored of storedTokens) {
    const { compare } = await import('bcrypt');
    const match = await compare(incomingRefreshToken, stored.tokenHash);
    if (match) {
      matchedToken = stored;
      break;
    }
  }

  if (!matchedToken) {
    // Potential token reuse — revoke all tokens for this user (breach response)
    await prisma.refreshToken.deleteMany({ where: { userId: payload.userId } });
    throw new AppError(401, 'Refresh token reuse detected. Please log in again.');
  }

  // 3. Rotate: delete old token, issue new pair
  await prisma.refreshToken.delete({ where: { id: matchedToken.id } });

  const user = await prisma.user.findUniqueOrThrow({
    where: { id: payload.userId },
  });

  const newPayload = { userId: user.id, email: user.email, role: user.role as GlobalRole };
  const newAccessToken = signAccessToken(newPayload);
  const newRefreshToken = signRefreshToken(newPayload);

  const { hash } = await import('bcrypt');
  const hashedRefresh = await hash(newRefreshToken, 12);
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: hashedRefresh,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  return { accessToken: newAccessToken, refreshToken: newRefreshToken };
}

// ─── Logout ───────────────────────────────────────────────────────────────────

export async function logoutUser(
  refreshToken: string | undefined,
): Promise<void> {
  if (!refreshToken) return;

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    return; // already invalid — nothing to revoke
  }

  const storedTokens = await prisma.refreshToken.findMany({
    where: { userId: payload.userId },
  });

  const { compare } = await import('bcrypt');
  for (const stored of storedTokens) {
    const match = await compare(refreshToken, stored.tokenHash);
    if (match) {
      await prisma.refreshToken.delete({ where: { id: stored.id } });
      break;
    }
  }
}

// ─── Get current user ─────────────────────────────────────────────────────────

export async function getUserById(userId: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, 'User not found');
  return toSafeUser({ ...user, role: user.role as GlobalRole });
}