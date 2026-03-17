import { Router } from "express"
import { createBoard, getBoards, deleteBoard } from "./board.controller"
import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { ProjectRole } from "@prisma/client"

const router = Router()

router.post(
  "/",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  createBoard
)

router.get(
  "/:projectId",
  requireAuth,
  getBoards
)

router.delete(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  deleteBoard
)
export default router