import prisma from "../config/prisma"

export async function createNotification(
  userId: string,
  message: string
) {

  return prisma.notification.create({
    data: {
      userId,
      message
    }
  })

}

export async function getNotifications(userId: string) {

  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" }
  })

}

export async function markNotificationRead(id: string, userId: string) {

  return prisma.notification.update({
    where: { id },
    data: { read: true }
  })

}