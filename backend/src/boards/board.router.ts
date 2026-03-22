import { Router } from "express"
import { createBoard, getBoards, updateBoard, deleteBoard } from "./board.controller"
import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { checkNotArchived } from "../middleware/checkNotArchived"
import { ProjectRole } from "@prisma/client"

const router = Router()

router.get("/:projectId", requireAuth, getBoards)

router.post("/",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  createBoard
)

router.patch(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  updateBoard
)

router.delete(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  deleteBoard
)

export default router