import {Router} from "express"
import * as memberController from "./member.controller"
import {requireAuth} from "../middleware/requireAuth"
import {requireProjectRole} from "../middleware/requireProjectRole"
import {checkNotArchived} from "../middleware/checkNotArchived"
import {ProjectRole} from "@prisma/client"

const router = Router()

router.get(
  "/:projectId/members",
  requireAuth,
  memberController.getMembers
)

router.post(
  "/:projectId/members",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  memberController.addMember
)

router.patch(
  "/:projectId/members/:userId",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  memberController.updateMemberRole
)

router.delete(
  "/:projectId/members/:userId",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  memberController.removeMember
)

export default router