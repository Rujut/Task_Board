import {Router} from "express"
import {createBoard,getBoards,updateBoard,deleteBoard} from "./board.controller"
import {requireAuth} from "../middleware/requireAuth"
import {requireProjectRole} from "../middleware/requireProjectRole"
import {ProjectRole} from "@prisma/client"

const router = Router()

// any project member can view boards
router.get("/:projectId",requireAuth,getBoards)

// only projectadmin can create boards
router.post("/",requireAuth,requireProjectRole(ProjectRole.PROJECT_ADMIN),createBoard)

// only project admin can rename boards
router.patch("/:id",requireAuth,requireProjectRole(ProjectRole.PROJECT_ADMIN),updateBoard)

// only project admin can delete boards
router.delete("/:id",requireAuth,requireProjectRole(ProjectRole.PROJECT_ADMIN),deleteBoard)

export default router