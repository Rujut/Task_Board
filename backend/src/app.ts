import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import dotenv from "dotenv"

dotenv.config()

import authRouter from "./auth/auth.router"      
import { errorHandler } from "./utils/errors"

const app = express()

app.use(cors())
app.use(express.json())
app.use(cookieParser())


app.get("/", (_req, res) => {
  res.send("Task Board API running")
})

app.use("/auth", authRouter) 

app.use(errorHandler)

const PORT = 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})