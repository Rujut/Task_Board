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
      const projectId: string | undefined =
        req.params.projectId ||
        req.body.projectId ||
        (req.query.projectId as string | undefined) ||
        req.params.id;
      if (!userId || !projectId) {
        throw new AppError(400, "Project ID or User ID missing");
      }
      //Global Admin bypass
      if (req.user?.role === "GLOBAL_ADMIN") {
        next();
        return;
      }
      //Project membership check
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