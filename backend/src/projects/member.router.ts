import { Router } from "express";
import * as memberController from "./member.controller";
import { requireAuth } from "../middleware/requireAuth";
import { requireProjectRole } from "../middleware/requireProjectRole";
import { ProjectRole } from "@prisma/client";

const router = Router();

router.post(
  "/:projectId/members",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  memberController.addMember
);

router.delete(
  "/:projectId/members/:userId",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  memberController.removeMember
);

export default router;