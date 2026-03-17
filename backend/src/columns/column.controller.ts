import { Request, Response } from "express"
import * as columnService from "./column.service"

export async function createColumn(req: Request, res: Response) {
  const { name, boardId, position } = req.body

  const column = await columnService.createColumn(req, res)

  res.json(column)
}

export async function getColumns(req: Request, res: Response) {
  const { boardId } = req.query as { boardId: string }

  const columns = await columnService.getColumns(boardId)

  res.json(columns)
}

export async function updateColumn(req: Request, res: Response) {
  const { id } = req.params as { id: string }
  const { name, position } = req.body

  const column = await columnService.updateColumn(
    id,
    name,
    position
  )

  res.json(column)
}

export async function deleteColumn(req: Request, res: Response) {
  const { id } = req.params as { id: string }

  await columnService.deleteColumn(id)

  res.json({ message: "Column deleted" })
}

export async function reorderColumns(req: Request, res: Response) {

  const { columns } = req.body

  const result = await columnService.reorderColumns(columns)

  res.json(result)
}