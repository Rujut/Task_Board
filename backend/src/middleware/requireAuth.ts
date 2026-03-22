import {Request, Response, NextFunction} from 'express';
import {verifyAccessToken} from '../utils/jwt.utils';
import {AppError} from '../utils/errors';
import {JwtPayload, GlobalRole} from '../types/auth.types';
import {ProjectRole} from '@prisma/client';

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
      projectRole?: ProjectRole;
    }
  }
}

export function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    let token: string | undefined;
    //try Authorization header
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.split(' ')[1];
    }
    //fallback to cookie
    if(!token){
      token = req.cookies['access_token'];
    }
    if(!token){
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

export function requireRole(role: GlobalRole) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user || req.user.role !== role) {
      return next(new AppError(403, 'Insufficient permissions'));
    }
    next();
  };
}