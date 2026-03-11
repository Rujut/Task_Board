import { Request, Response, NextFunction } from 'express';
import prisma from '../config/prisma';
import { AppError } from '../utils/errors';

// ─── Project role type ────────────────────────────────────────────────────────
export type ProjectRole = 'PROJECT_ADMIN' | 'MEMBER' | 'VIEWER';

// ─── Role hierarchy (higher index = more permissions) ────────────────────────
const ROLE_HIERARCHY: ProjectRole[] = ['VIEWER', 'MEMBER', 'PROJECT_ADMIN'];

function hasMinimumRole(userRole: ProjectRole, requiredRole: ProjectRole): boolean {
  return ROLE_HIERARCHY.indexOf(userRole) >= ROLE_HIERARCHY.indexOf(requiredRole);
}

// ─── requireProjectRole ───────────────────────────────────────────────────────
/**
 * Checks that the logged-in user has at least the required role in the project.
 * Expects:
 *  - req.user to be set by requireAuth middleware
 *  - req.params.projectId to be present in the route
 *
 * Usage:
 *   router.post('/:projectId/boards', requireAuth, requireProjectRole('PROJECT_ADMIN'), handler)
 *   router.get('/:projectId/issues', requireAuth, requireProjectRole('VIEWER'), handler)
 */
export function requireProjectRole(minimumRole: ProjectRole) {
  return async (
    req: Request<{ projectId?: string }>,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    try {
      const userId = req.user?.userId;
      const projectId = req.params.projectId;


      if (!userId) {
        return next(new AppError(401, 'Authentication required'));
      }

      if (!projectId) {
        return next(new AppError(400, 'Project ID is required'));
      }

      // Global admins bypass all project-level role checks
      if (req.user?.role === 'GLOBAL_ADMIN') {
        return next();
      }

      // Look up the user's membership in this project
      const membership = await prisma.projectMember.findFirst({
        where: { userId, projectId },
      });

      if (!membership) {
        return next(new AppError(403, 'You are not a member of this project'));
      }

      const userRole = membership.role as ProjectRole;

      if (!hasMinimumRole(userRole, minimumRole)) {
        return next(
          new AppError(
            403,
            `This action requires ${minimumRole} role or higher`,
          ),
        );
      }

      // Attach project role to request for use in controllers
      req.projectRole = userRole;
      next();
    } catch (err) {
      next(err);
    }
  };
}