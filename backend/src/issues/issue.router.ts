import {Router} from "express"
import * as issueController from "./issue.controller"
import {requireAuth} from "../middleware/requireAuth"
import {requireProjectRole} from "../middleware/requireProjectRole"
import {checkNotArchived} from "../middleware/checkNotArchived"
import {ProjectRole} from "@prisma/client"
import {getAuditLogs} from "./audit.controller"

const router = Router()


router.get("/",             requireAuth, issueController.getIssues)
router.get("/my-tasks",     requireAuth, issueController.getMyTasks)
router.get("/:id/subtasks", requireAuth, issueController.getSubtasks)
router.get("/:issueId/audit", requireAuth, getAuditLogs)
router.get("/:id",          requireAuth, issueController.getIssueById)


router.post(
  "/",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  checkNotArchived,
  issueController.createIssue
)

router.patch(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  checkNotArchived,
  issueController.updateIssue
)

router.delete(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  issueController.deleteIssue
)

router.patch(
  "/:id/move",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  checkNotArchived,
  issueController.moveIssue
)

router.patch(
  "/:id/assign",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  checkNotArchived,
  issueController.assignIssue
)

router.post(
  "/:id/subtask",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  checkNotArchived,
  issueController.createSubtask
)
export default router