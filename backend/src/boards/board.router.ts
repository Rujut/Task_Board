import { Router } from "express"
import { createBoard, getBoards, updateBoard, deleteBoard } from "./board.controller"
import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { ProjectRole } from "@prisma/client"

const router = Router()

// Any project member can view boards
router.get(
  "/:projectId",
  requireAuth,
  getBoards
)

// Only Project Admins can create boards
router.post(
  "/",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  createBoard
)

// Only Project Admins can rename boards
router.patch(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  updateBoard
)

// Only Project Admins can delete boards
router.delete(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  deleteBoard
)

export default router