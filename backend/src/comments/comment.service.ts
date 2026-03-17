import prisma from "../config/prisma"
import { createNotification } from "../notifications/notification.service"

export async function createComment(
  content: string,
  issueId: string,
  userId: string
) {

  const issue = await prisma.issue.findUnique({
    where: { id: issueId }
  })

  if (!issue) {
    throw new Error("Issue not found")
  }

  if(issue?.reporterId !== userId){
    await createNotification(
        issue!.reporterId,
        "New comment added to your issue"
    )
  }
  return prisma.comment.create({
    data: {
      content,
      issueId,
      userId
    },
    include: {
      user: true
    }
  })
}

export async function getComments(issueId: string) {

  return prisma.comment.findMany({
    where: { issueId },
    orderBy: { createdAt: "asc" },
    include: {
      user: true
    }
  })

}

export async function updateComment(
  id: string,
  content: string,
  userId: string
) {

  const comment = await prisma.comment.findUnique({
    where: { id }
  })

  if (!comment) {
    throw new Error("Comment not found")
  }

  if (comment.userId !== userId) {
    throw new Error("You can only edit your own comments")
  }

  return prisma.comment.update({
    where: { id },
    data: { content }
  })

}

export async function deleteComment(
  id: string,
  userId: string
) {

  const comment = await prisma.comment.findUnique({
    where: { id }
  })

  if (!comment) {
    throw new Error("Comment not found")
  }

  if (comment.userId !== userId) {
    throw new Error("You can only delete your own comments")
  }

  return prisma.comment.delete({
    where: { id }
  })

}