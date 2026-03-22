import { Router } from "express"
import * as commentController from "./comment.controller"
import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { checkNotArchived } from "../middleware/checkNotArchived"
import { ProjectRole } from "@prisma/client"

const router = Router()

router.get("/", requireAuth, commentController.getComments)

router.post(
  "/",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  checkNotArchived,
  commentController.createComment
)

router.patch(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  checkNotArchived,
  commentController.updateComment
)

router.delete(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.MEMBER),
  checkNotArchived,
  commentController.deleteComment
)
export default router