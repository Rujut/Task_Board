import prisma from '../config/prisma';
import { hashPassword, comparePassword } from '../utils/password.utils';
import {signAccessToken,signRefreshToken,verifyRefreshToken} from '../utils/jwt.utils';
import { AppError } from '../utils/errors';
import { GlobalRole, RegisterBody, SafeUser } from '../types/auth.types';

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

export async function registerUser(body: RegisterBody): Promise<SafeUser> {
  const { name, email, password } = body;
  //checks if email already exists or not
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError(409, 'Email already in use');
  }
  //hasing the password
  const passwordHash = await hashPassword(password);
  const user = await prisma.user.create({
    data: { name, email, passwordHash, role: 'USER',},
  });
  return toSafeUser(user);
}

export async function loginUser(
  email: string,
  password: string,
): Promise<{ accessToken: string; refreshToken: string; user: SafeUser }> {
  const user = await prisma.user.findUnique({ where: { email } });

  const INVALID = 'Invalid email or password';
  if (!user) throw new AppError(401, INVALID);
  //compared entered password with stored hashed one
  const valid = await comparePassword(password, user.passwordHash);
  if (!valid) throw new AppError(401, INVALID);

  const payload = { userId: user.id, email: user.email, role: user.role};
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);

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

export async function refreshSession(
  incomingRefreshToken: string,
): Promise<{ accessToken: string; refreshToken: string }> {
  let payload;
  try {
    payload = verifyRefreshToken(incomingRefreshToken);
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token');
  }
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
    await prisma.refreshToken.deleteMany({ where: { userId: payload.userId } });
    throw new AppError(401, 'Refresh token reuse detected. Please log in again.');
  }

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

export async function logoutUser(
  refreshToken: string | undefined,
): Promise<void> {
  if (!refreshToken) return;

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    return;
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


export async function getUserById(userId: string): Promise<SafeUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AppError(404, 'User not found');
  return toSafeUser({ ...user, role: user.role as GlobalRole });
}