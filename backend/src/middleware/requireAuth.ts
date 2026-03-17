import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken } from '../utils/jwt.utils';
import { AppError } from '../utils/errors';
import { JwtPayload, GlobalRole } from '../types/auth.types';
import { ProjectRole } from '@prisma/client';

// ─── Augment Express Request to carry the decoded user ────────────────────────
declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      projectRole?: ProjectRole;
    }
  }
}

// ─── requireAuth ─────────────────────────────────────────────────────────────
/**
 * Middleware that validates the access token stored in the HTTP-only cookie.
 * Attaches the decoded payload to `req.user` for downstream handlers.
 */
export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    let token: string | undefined;

    // 1️⃣ Try Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }

    // 2️⃣ Fallback to cookie
    if (!token) {
      token = req.cookies['access_token'];
    }

    if (!token) {
      throw new AppError(401, 'Authentication required');
    }

    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
    } else {
      next(new AppError(401, 'Invalid or expired access token'));
    }
  }
}

// ─── requireRole ─────────────────────────────────────────────────────────────
/**
 * Factory that produces a middleware enforcing a minimum global role.
 * Usage: router.post('/admin-only', requireAuth, requireRole(GlobalRole.GLOBAL_ADMIN), handler)
 */
export function requireRole(role: GlobalRole) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || req.user.role !== role) {
      return next(new AppError(403, 'Insufficient permissions'));
    }
    next();
  };
}