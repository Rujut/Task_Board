import { Router } from "express"
import {
  createColumn,
  getColumns,
  updateColumn,
  deleteColumn,
  reorderColumns
} from "./column.controller"

import { requireAuth } from "../middleware/requireAuth"
import { requireProjectRole } from "../middleware/requireProjectRole"
import { ProjectRole } from "@prisma/client"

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

// MUST BE ABOVE /:id 
router.patch(
  "/reorder",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  reorderColumns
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

export default router