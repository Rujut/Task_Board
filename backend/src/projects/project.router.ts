import {Router} from "express"
import * as projectController from "./project.controller"
import {requireAuth, requireRole} from "../middleware/requireAuth"
import {requireProjectRole} from "../middleware/requireProjectRole"
import {GlobalRole, ProjectRole} from "@prisma/client"

const router = Router()

router.post(
  "/",
  requireAuth,
  requireRole(GlobalRole.GLOBAL_ADMIN),
  projectController.createProject
)

router.get("/", requireAuth, projectController.getProjects)
router.get("/:id", requireAuth, projectController.getProjectById)
router.patch(
  "/:id",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  projectController.updateProject
)

router.patch(
  "/:id/archive",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  projectController.archiveProject
)

// Project Admins,Global Admins can reactivate
router.patch(
  "/:id/unarchive",
  requireAuth,
  requireProjectRole(ProjectRole.PROJECT_ADMIN),
  projectController.unarchiveProject
)

export default router