import prisma from "../config/prisma"

const DEDUP_WINDOW_MS = 5_000  // 5s

export async function createNotification(userId: string, message: string) {
  // check if an identical notification was created in the last 5s
  const dedupCutoff = new Date(Date.now() - DEDUP_WINDOW_MS)
  const existing = await prisma.notification.findFirst({
    where: {
      userId,
      message,
      createdAt: { gte: dedupCutoff }
    }
  })
  //silently skip (not an error, just a duplicate)
  if (existing) return existing
  return prisma.notification.create({
    data: { userId, message }
  })
}

export async function getNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" }
  })
}

export async function markNotificationRead(id: string, userId: string) {
  //verify ownership before marking read
  const notification = await prisma.notification.findFirst({
    where: { id, userId }
  })
  if (!notification) throw new Error("Notification not found")
  return prisma.notification.update({
    where: { id },
    data: { read: true }
  })
}

export async function markAllNotificationsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, read: false },
    data: { read: true }
  })
}