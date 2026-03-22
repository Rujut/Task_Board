import { Request, Response, NextFunction } from "express"
import * as columnService from "./column.service"

export async function createColumn(req: Request, res: Response, next: NextFunction) {
  try {
    const { name, boardId, position } = req.body
    // checking name and boarid
    if (!name || !boardId) {
      return res.status(400).json({message: "name and boardId required"})
    }
    //if all okay creates column
    const column = await columnService.createColumn(name, boardId, position)
    res.status(201).json(column)
  } catch (err) {next(err)}
}

export async function getColumns(req: Request, res: Response, next: NextFunction) {
  try {
    const { boardId } = req.query as { boardId: string }
    const columns = await columnService.getColumns(boardId)
    res.json(columns)
  } catch (err) {
    next(err)
  }
}

export async function updateColumn(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { name, position } = req.body
    const column = await columnService.updateColumn(id, name, position)
    res.json(column)
  } catch (err) {
    next(err)
  }
}

export async function deleteColumn(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    await columnService.deleteColumn(id)
    res.json({ message: "Column deleted" })
  } catch (err) {
    next(err)
  }
}

export async function reorderColumns(req: Request, res: Response, next: NextFunction) {
  try {
    const { columns } = req.body
    const result = await columnService.reorderColumns(columns)
    res.json(result)
  } catch (err) {
    next(err)
  }
}