import { Router } from "express"
import * as commentController from "./comment.controller"
import { requireAuth } from "../middleware/requireAuth"

const router = Router()

router.post(
  "/",
  requireAuth,
  commentController.createComment
)

router.get(
  "/",
  requireAuth,
  commentController.getComments
)

router.patch(
  "/:id",
  requireAuth,
  commentController.updateComment
)

router.delete(
  "/:id",
  requireAuth,
  commentController.deleteComment
)

export default router