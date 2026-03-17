import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import dotenv from "dotenv"

dotenv.config()

import authRouter from "./auth/auth.router" 
import projectRouter from "./projects/project.router"  
import boardRouter from "./boards/board.router"
import columnRouter from "./columns/column.router" 
import issueRouter from "./issues/issue.router"
import userRouter from "./users/user.router" 
import memberRouter from "./projects/member.router" 
import commentRouter from "./comments/comment.router"
import notificationRouter from "./notifications/notification.router"
import { errorHandler } from "./utils/errors"
import { requireAuth, requireRole } from "./middleware/requireAuth"
import { requireProjectRole } from "./middleware/requireProjectRole"
import { isModuleNamespaceObject } from "node:util/types"

const app = express()

app.use(cors())
app.use(express.json())
app.use(cookieParser())


app.get("/", (_req, res) => {
  res.send("Task Board API running")
})

app.use("/auth", authRouter) 
app.use("/projects",projectRouter)
app.use("/boards",boardRouter)
app.use("/columns",columnRouter)
app.use("/issues",issueRouter)
app.use("/users",userRouter)
app.use("/projects",memberRouter)
app.use("/comments",commentRouter)
app.use("/notifications",notificationRouter)
app.get("/admin/stats", requireAuth, requireRole('GLOBAL_ADMIN'), (_req, res) => {
  res.json({ message: "Global Admin access granted" })
})

app.get("/projects/:projectId/boards", requireAuth, requireProjectRole('VIEWER'), (_req, res) => {
  res.json({ message: "Project access granted" })
})
app.use(errorHandler)

const PORT = 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})