import jwt from 'jsonwebtoken';
import { JwtPayload } from '../types/auth.types';

// ─── Read secrets from env (validated at startup in config/env.ts) ────────────
const ACCESS_SECRET = process.env['JWT_ACCESS_SECRET'] as string;
const REFRESH_SECRET = process.env['JWT_REFRESH_SECRET'] as string;

const ACCESS_EXPIRY = '15m';   // short-lived
const REFRESH_EXPIRY = '7d';   // long-lived

// ─── Access token ─────────────────────────────────────────────────────────────
export function signAccessToken(payload: JwtPayload): string {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn: ACCESS_EXPIRY });
}

export function verifyAccessToken(token: string): JwtPayload {
  return jwt.verify(token, ACCESS_SECRET) as JwtPayload;
}

// ─── Refresh token ────────────────────────────────────────────────────────────
export function signRefreshToken(payload: JwtPayload): string {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: REFRESH_EXPIRY });
}

export function verifyRefreshToken(token: string): JwtPayload {
  return jwt.verify(token, REFRESH_SECRET) as JwtPayload;
}

// ─── Cookie helpers ───────────────────────────────────────────────────────────
export const ACCESS_COOKIE = 'access_token';
export const REFRESH_COOKIE = 'refresh_token';

/** Milliseconds matching the refresh token lifetime (7 days). */
export const REFRESH_COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;