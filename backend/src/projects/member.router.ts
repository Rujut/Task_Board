import { Router } from "express";
import * as memberController from "./member.controller";
import { requireAuth } from "../middleware/requireAuth";
import { requireProjectRole } from "../middleware/requireProjectRole";
import { ProjectRole } from "@prisma/client";

const router = Router();

// Get all members — any project member can view
router.get(
  "/:projectId/members",
  requireAuth,
  memberController.getMembers
);

// Add member — only Project Admins / Global Admins
router.post(
  "/:projectId/members",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  memberController.addMember
);

// Update member role — only Project Admins / Global Admins
router.patch(
  "/:projectId/members/:userId",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  memberController.updateMemberRole
);

// Remove member — only Project Admins / Global Admins
router.delete(
  "/:projectId/members/:userId",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  memberController.removeMember
);

export default router;