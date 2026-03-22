import {Request,Response,NextFunction} from "express"
import * as boardService from "./board.service"

export async function createBoard(req: Request, res: Response, next: NextFunction) {
  try {
    const { projectId, name } = req.body
    //checking projectid, project name
    if (!projectId || !name) {
      return res.status(400).json({ message: "projectId and name are required" })
    }
    const board = await boardService.createBoard(projectId, name)
    res.status(201).json(board)
  } catch (err) {
    next(err)
  }
}

export async function getBoards(req: Request, res: Response, next: NextFunction) {
  try {
    const projectId = req.params.projectId as string
    const boards = await boardService.getBoards(projectId)
    res.json(boards)
  } catch (err) {
    next(err)
  }
}

export async function updateBoard(req: Request, res: Response, next: NextFunction) {
  try {
    const boardId = req.params.id as string
    const { name } = req.body
    //if name not given returns error
    if (!name) {
      return res.status(400).json({ message: "name is required" })
    }
    const board = await boardService.updateBoard(boardId, name)
    res.json(board)
  } catch (err) {
    next(err)
  }
}

export async function deleteBoard(req: Request, res: Response, next: NextFunction) {
  try {
    const boardId = req.params.id as string
    await boardService.deleteBoard(boardId)
    res.json({ message: "Board deleted" })
  } catch (err) {
    next(err)
  }
}