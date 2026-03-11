import { Request, Response, NextFunction } from 'express';
import * as authService from './auth.service';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REFRESH_COOKIE_MAX_AGE,
} from '../utils/jwt.utils';
import { AppError } from '../utils/errors';
import { RegisterBody, LoginBody } from '../types/auth.types';

// ─── Shared cookie options ────────────────────────────────────────────────────

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,                                    // JS cannot read it
  secure: process.env['NODE_ENV'] === 'production', // HTTPS only in prod
  sameSite: 'strict' as const,
};

// ─── POST /auth/register ──────────────────────────────────────────────────────

export async function register(
  req: Request<object, object, RegisterBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
      throw new AppError(400, 'name, email and password are required');
    }

    // Basic email format check (full validation via a library is fine too)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw new AppError(400, 'Invalid email format');
    }

    if (password.length < 8) {
      throw new AppError(400, 'Password must be at least 8 characters');
    }

    const user = await authService.registerUser({ name, email, password });
    res.status(201).json({ message: 'Registration successful', user });
  } catch (err) {
    next(err);
  }
}

// ─── POST /auth/login ─────────────────────────────────────────────────────────

export async function login(
  req: Request<object, object, LoginBody>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      throw new AppError(400, 'email and password are required');
    }

    const { accessToken, refreshToken, user } = await authService.loginUser(
      email,
      password,
    );

    // Access token: short-lived cookie (15 min)
    res.cookie(ACCESS_COOKIE, accessToken, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 15 * 60 * 1000,
    });

    // Refresh token: long-lived cookie (7 days)
    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: REFRESH_COOKIE_MAX_AGE,
    });

    res.status(200).json({ message: 'Login successful', user });
  } catch (err) {
    next(err);
  }
}

// ─── POST /auth/refresh ───────────────────────────────────────────────────────

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const incomingRefreshToken: string | undefined =
      req.cookies[REFRESH_COOKIE];

    if (!incomingRefreshToken) {
      throw new AppError(401, 'No refresh token provided');
    }

    const { accessToken, refreshToken } =
      await authService.refreshSession(incomingRefreshToken);

    res.cookie(ACCESS_COOKIE, accessToken, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 15 * 60 * 1000,
    });

    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: REFRESH_COOKIE_MAX_AGE,
    });

    res.status(200).json({ message: 'Tokens refreshed' });
  } catch (err) {
    next(err);
  }
}

// ─── POST /auth/logout ────────────────────────────────────────────────────────

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken: string | undefined = req.cookies[REFRESH_COOKIE];
    await authService.logoutUser(refreshToken);

    res.clearCookie(ACCESS_COOKIE, BASE_COOKIE_OPTIONS);
    res.clearCookie(REFRESH_COOKIE, BASE_COOKIE_OPTIONS);

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

// ─── GET /auth/me  (protected — requireAuth middleware must run first) ─────────

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    // req.user is set by the requireAuth middleware
    const user = await authService.getUserById(req.user!.userId);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}