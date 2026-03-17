import { Router } from "express"
import * as issueController from "./issue.controller"
import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { ProjectRole } from "@prisma/client"
import { getAuditLogs } from "./audit.controller" 

const router = Router()

router.post("/", requireAuth, requireProjectRole(ProjectRole.MEMBER),issueController.createIssue)

router.get("/", requireAuth, issueController.getIssues)

router.patch("/:id", requireAuth, issueController.updateIssue)

router.delete("/:id", requireAuth, issueController.deleteIssue)

router.patch("/:id/move", requireAuth, issueController.moveIssue)

router.patch(
  "/:id/assign",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  issueController.assignIssue
)

router.post(
  "/:id/subtask",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  issueController.createSubtask
)

router.get(
    "/:issueId/audit",
    requireAuth,
    getAuditLogs
)

export default router