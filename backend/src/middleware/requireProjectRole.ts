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

      const projectId =
        req.params.projectId ||
        req.body.projectId ||
        req.query.projectId;

      if (!userId || !projectId) {
        throw new AppError(400, "Project ID missing");
      }

      const membership = await prisma.projectMember.findFirst({
        where: {
          userId,
          projectId
        }
      });

      if (!membership) {
        throw new AppError(403, "Not a project member");
      }

      const roleHierarchy = {
        VIEWER: 1,
        MEMBER: 2,
        PROJECT_ADMIN: 3
      };

      if (
        roleHierarchy[membership.role] <
        roleHierarchy[requiredRole]
      ) {
        throw new AppError(403, "Insufficient project permissions");
      }

      req.projectRole = membership.role;

      next();

    } catch (err) {
      next(err);
    }
  };
}