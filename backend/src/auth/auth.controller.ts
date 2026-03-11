import { Request, Response, NextFunction } from 'express';
import * as authService from './auth.service';
import {
  ACCESS_COOKIE,
  REFRESH_COOKIE,
  REFRESH_COOKIE_MAX_AGE,
} from '../utils/jwt.utils';
import { AppError } from '../utils/errors';
import { RegisterBody, LoginBody } from '../types/auth.types';

const BASE_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env['NODE_ENV'] === 'production',
  sameSite: 'strict' as const,
  path: '/', // Ensure path is explicit for reliable clearing
};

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

    res.cookie(ACCESS_COOKIE, accessToken, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: 15 * 60 * 1000,
    });

    res.cookie(REFRESH_COOKIE, refreshToken, {
      ...BASE_COOKIE_OPTIONS,
      maxAge: REFRESH_COOKIE_MAX_AGE,
    });

    // FIX: Include accessToken in the body so the client can use it
    res.status(200).json({ 
      message: 'Login successful', 
      accessToken, 
      user 
    });
  } catch (err) {
    next(err);
  }
}

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const incomingRefreshToken: string | undefined = req.cookies[REFRESH_COOKIE];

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

    // FIX: Added JSON response body
    res.status(200).json({ 
      message: 'Tokens refreshed', 
      accessToken 
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const refreshToken: string | undefined = req.cookies[REFRESH_COOKIE];
    await authService.logoutUser(refreshToken);

    // FIX: Ensure options match exactly to guarantee browser clears them
    res.clearCookie(ACCESS_COOKIE, BASE_COOKIE_OPTIONS);
    res.clearCookie(REFRESH_COOKIE, BASE_COOKIE_OPTIONS);

    res.status(200).json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const user = await authService.getUserById(req.user!.userId);
    res.status(200).json({ user });
  } catch (err) {
    next(err);
  }
}