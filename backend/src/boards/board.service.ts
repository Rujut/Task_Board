import prisma from "../config/prisma"

export async function createBoard(projectId: string, name: string) {

  const board = await prisma.board.create({
    data: {
      name,
      projectId,
      columns: {
        create: [
          { name: "To Do", position: 1 },
          { name: "In Progress", position: 2 },
          { name: "Done", position: 3 }
        ]
      }
    },
    include: {
      columns: true
    }
  })

  return board
}

export async function getBoards(projectId: string) {

  return prisma.board.findMany({
    where: { projectId },
    include: {
      columns: {
        orderBy: {
          position: "asc"
        }
      }
    }
  })

}

export async function deleteBoard(boardId: string) {

  return prisma.board.delete({
    where: { id: boardId }
  })

}