import {Router} from "express"
import * as commentController from "./comment.controller"
import {requireAuth} from "../middleware/requireAuth"
import {requireProjectRole} from "../middleware/requireProjectRole"
import {ProjectRole} from "@prisma/client"

const router = Router()

// anyone in the project can read comments
router.get("/",requireAuth,commentController.getComments)

// MEMBER and above can create comments, viewers are readonly
router.post("/",requireAuth,requireProjectRole(ProjectRole.MEMBER),commentController.createComment)

// MEMBER and above can edit their own comments
router.patch("/:id",requireAuth,requireProjectRole(ProjectRole.MEMBER),commentController.updateComment)

// MEMBER and above can delete their own comments
router.delete("/:id",requireAuth,requireProjectRole(ProjectRole.MEMBER),commentController.deleteComment)

export default router