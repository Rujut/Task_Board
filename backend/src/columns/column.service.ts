import prisma from "../config/prisma"

export async function createColumn(name: string, boardId: string, position?: number, wipLimit?: number) {
  return prisma.column.create({
    data: {
      name,
      boardId,
      position: position ?? 1,
      ...(wipLimit !== undefined && { wipLimit })
    }
  })
}

export async function getColumns(boardId: string) {
  return prisma.column.findMany({
    where: { boardId },
    orderBy: { position: "asc" }
  })
}

export async function updateColumn(id: string, name?: string, position?: number, wipLimit?: number) {
  // only include fields that were actually sent ,avoids overwriting with undefined
  const data: { name?: string; position?: number; wipLimit?: number | null } = {}
  if (name !== undefined) data.name = name
  if (position !== undefined) data.position = position
  if (wipLimit !== undefined) data.wipLimit = wipLimit === 0 ? null : wipLimit
  return prisma.column.update({
    where: { id },
    data
  })
}

export async function deleteColumn(id: string) {
  //deleting in order safely otherwise cause error in different order
  const issues = await prisma.issue.findMany({ where: { columnId: id } })
  const issueIds = issues.map(i => i.id)
  return prisma.$transaction([
    prisma.comment.deleteMany({where: {issueId: {in:issueIds}}}),
    prisma.auditLog.deleteMany({where: {issueId: {in:issueIds}}}),
    prisma.issue.deleteMany({where: {columnId:id}}),
    prisma.column.delete({where: {id}})
  ])
}

export async function reorderColumns(columns: {id:string; position:number}[]) {
  const updates = columns.map(col =>
    prisma.column.update({
      where: {id: col.id},
      data: {position: col.position}
    })
  )
  return prisma.$transaction(updates)
}