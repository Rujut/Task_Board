import prisma from "../config/prisma"
import { Request, Response } from "express"

export async function createColumn(req: Request, res: Response) {

  const { name, boardId, position } = req.body as { name: string; boardId: string; position?: number }

  if (!name || !boardId) {
    return res.status(400).json({
      message: "name and boardId required"
    })
  }

  const column = await prisma.column.create({
    data: {
      name,
      boardId,
      position: position ?? 1
    }
  })

  res.status(201).json(column)
}

export async function getColumns(boardId: string) {
  return prisma.column.findMany({
    where: { boardId },
    orderBy: { position: "asc" }
  })
}

export async function updateColumn(
  id: string,
  name: string,
  position: number
) {
  return prisma.column.update({
    where: { id },
    data: {
      name,
      position
    }
  })
}

export async function deleteColumn(id: string) {
  return prisma.column.delete({
    where: { id }
  })
}

export async function reorderColumns(columns: { id: string, position: number }[]) {

  const updates = columns.map(col =>
    prisma.column.update({
      where: { id: col.id },
      data: { position: col.position }
    })
  )

  return prisma.$transaction(updates)
}