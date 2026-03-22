import { Request, Response, NextFunction } from "express";
import prisma from "../config/prisma";
import { AppError } from "../utils/errors";
import { ProjectRole } from "@prisma/client";

export function requireProjectRole(requiredRole: ProjectRole) {
  return async function (
    req: Request,
    _res: Response,
    next: NextFunction
  ) {
    try {
      const userId = req.user?.userId;

      // ── Resolve projectId ─────────────────────────────────────────────────
      // Priority order matters:
      // 1. req.params.projectId  — explicit project param (member routes: /:projectId/members)
      // 2. req.body.projectId    — sent in request body (column/board/issue create & move)
      // 3. req.query.projectId   — sent as query string
      // 4. req.params.id         — LAST RESORT only, for routes like PATCH /projects/:id
      //                            NOT safe for column/board/issue routes where :id is not a project ID
      const projectId: string | undefined =
        req.params.projectId ||
        req.body.projectId ||
        (req.query.projectId as string | undefined) ||
        req.params.id;

      if (!userId || !projectId) {
        throw new AppError(400, "Project ID or User ID missing");
      }

      // ── Global Admin bypass ───────────────────────────────────────────────
      if (req.user?.role === "GLOBAL_ADMIN") {
        next();
        return;
      }

      // ── Project membership check ──────────────────────────────────────────
      const membership = await prisma.projectMember.findFirst({
        where: { userId, projectId },
      });

      if (!membership) {
        throw new AppError(403, "Insufficient permissions");
      }

      const roleHierarchy: Record<ProjectRole, number> = {
        VIEWER: 1,
        MEMBER: 2,
        PROJECT_ADMIN: 3,
      };

      if (roleHierarchy[membership.role] < roleHierarchy[requiredRole]) {
        throw new AppError(403, "Insufficient permissions");
      }

      req.projectRole = membership.role;
      next();
    } catch (err) {
      next(err);
    }
  };
}