import { Router } from "express"
import { createColumn, getColumns, updateColumn, deleteColumn, reorderColumns } from "./column.controller"
import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { checkNotArchived } from "../middleware/checkNotArchived"
import { ProjectRole } from "@prisma/client"

const router = Router()

router.get("/", requireAuth, getColumns)

router.post(
  "/",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  createColumn
)

router.patch(
  "/reorder",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  reorderColumns
)

router.patch(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  updateColumn
)

router.delete(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  checkNotArchived,
  deleteColumn
)

export default router