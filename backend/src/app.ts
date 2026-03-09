import express from "express"
import cors from "cors"
import cookieParser from "cookie-parser"
import dotenv from "dotenv"

const app = express()

app.use(cors())
app.use(express.json())
app.use(cookieParser())
dotenv.config()

app.get("/", (req, res) => {
  res.send("Task Board API running")
})

const PORT = 5000

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})