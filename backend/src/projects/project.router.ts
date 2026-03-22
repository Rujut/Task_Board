import {Router} from "express"
import * as projectController from "./project.controller"
import {requireAuth, requireRole} from "../middleware/requireAuth"
import {requireProjectRole} from "../middleware/requireProjectRole"
import {GlobalRole, ProjectRole} from "@prisma/client"

const router = Router()

//only Global Admins can create projects
router.post("/",requireAuth,requireRole(GlobalRole.GLOBAL_ADMIN),projectController.createProject)

//any authenticated member can list their projects
router.get("/",requireAuth,projectController.getProjects)

//get single project details
router.get("/:id",requireAuth,projectController.getProjectById)

//only Project Admins (or Global Admins via bypass) can update project info
router.patch("/:id",requireAuth,requireProjectRole(ProjectRole.PROJECT_ADMIN),projectController.updateProject)

// only Project Admins (or Global Admins via bypass) can archive
router.patch("/:id/archive",requireAuth,requireProjectRole(ProjectRole.PROJECT_ADMIN),projectController.archiveProject)

export default router