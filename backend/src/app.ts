import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import dotenv from "dotenv"

dotenv.config()

import authRouter from "./auth/auth.router"      
import { errorHandler } from "./utils/errors"
import { requireAuth, requireRole } from "./middleware/requireAuth"
import { requireProjectRole } from "./middleware/requireProjectRole"

const app = express()

app.use(cors())
app.use(express.json())
app.use(cookieParser())


app.get("/", (_req, res) => {
  res.send("Task Board API running")
})

app.use("/auth", authRouter) 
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