import prisma from "../config/prisma"

export async function createBoard(projectId: string, name: string) {
  // default columns
  const board = await prisma.board.create({
    data: {
      name,
      projectId,
      columns: {
        create: [
          { name: "To Do",       position: 1 },
          { name: "In Progress", position: 2 },
          { name: "Review",      position: 3 },
          { name: "Done",        position: 4 }
        ]
      }
    },
    include: { columns: true }
  })
  return board
}

export async function getBoards(projectId: string) {
  return prisma.board.findMany({
    where: { projectId },
    include: {
      //columns getting in ascending order
      columns: { orderBy: { position: "asc" } }
    }
  })
}

export async function updateBoard(boardId: string, name: string) {
  return prisma.board.update({
    where: { id: boardId },
    data: { name }
  })
}

export async function deleteBoard(boardId: string) {
  // we should delete in order to satisfy foreign key constraints:
  // 1st comments ,next auditLogs ,next issues ,next columns,next board
  const columns = await prisma.column.findMany({where: { boardId }})
  const columnIds = columns.map(c => c.id)
  const issues = await prisma.issue.findMany({where: {columnId: {in: columnIds}}})
  const issueIds = issues.map(i => i.id)
  return prisma.$transaction([
    prisma.comment.deleteMany({where: {issueId: {in:issueIds}}}),
    prisma.auditLog.deleteMany({where: {issueId: {in:issueIds}}}),
    prisma.issue.deleteMany({where: {columnId: {in:columnIds}}}),
    prisma.column.deleteMany({where: {boardId}}),
    prisma.board.delete({where: {id: boardId}})
  ])
}