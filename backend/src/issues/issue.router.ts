import { Router } from "express"
import * as issueController from "./issue.controller"
import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { ProjectRole } from "@prisma/client"
import { getAuditLogs } from "./audit.controller"

const router = Router()

// MEMBER and above can create issues
router.post(
  "/",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  issueController.createIssue
)

// Anyone in the project can view all issues for a column
router.get(
  "/",
  requireAuth,
  issueController.getIssues
)

// FIX: Anyone in the project can view a single issue by id
// IMPORTANT: specific routes like /:id/subtasks and /:id/audit must come
// BEFORE the generic /:id route — otherwise Express matches /:id first
// and treats "subtasks" / "audit" as the id param

// Get subtasks of a story
router.get(
  "/:id/subtasks",
  requireAuth,
  issueController.getSubtasks
)

// Anyone in the project can view audit logs
router.get(
  "/:issueId/audit",
  requireAuth,
  getAuditLogs
)

// Get single issue by id — used by IssueModal to fetch parent title
router.get(
  "/:id",
  requireAuth,
  issueController.getIssueById
)

// MEMBER and above can edit issues
router.patch(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  issueController.updateIssue
)

// Only PROJECT_ADMIN can delete issues
router.delete(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  issueController.deleteIssue
)

// MEMBER and above can move issues between columns
router.patch(
  "/:id/move",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  issueController.moveIssue
)

// MEMBER and above can assign issues
router.patch(
  "/:id/assign",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  issueController.assignIssue
)

// MEMBER and above can create subtasks
router.post(
  "/:id/subtask",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  issueController.createSubtask
)

export default router