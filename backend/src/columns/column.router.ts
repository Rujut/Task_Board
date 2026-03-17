import { Router } from "express"
import {
  createColumn,
  getColumns,
  updateColumn,
  deleteColumn
} from "./column.controller"

import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { ProjectRole } from "@prisma/client"
import { reorderColumns } from "./column.service"

const router = Router()

router.post(
  "/",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  createColumn
)

router.get(
  "/",
  requireAuth,
  getColumns
)

router.patch(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  updateColumn
)

router.delete(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  deleteColumn
)

router.patch(
  "/reorder",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  reorderColumns
)

export default router