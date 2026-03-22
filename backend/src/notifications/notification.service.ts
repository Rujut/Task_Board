import prisma from "../config/prisma"

// ── Deduplication window ───────────────────────────────────────────────────
// If an identical notification (same userId + same message) was created
// within this window, skip creating a new one.
// This prevents duplicates from React StrictMode double-invocation in dev
// and race conditions in production.

const DEDUP_WINDOW_MS = 5_000  // 5 seconds

// ── createNotification ─────────────────────────────────────────────────────

export async function createNotification(userId: string, message: string) {
  // Check if an identical notification was created in the last 5 seconds
  const dedupCutoff = new Date(Date.now() - DEDUP_WINDOW_MS)

  const existing = await prisma.notification.findFirst({
    where: {
      userId,
      message,
      createdAt: { gte: dedupCutoff }
    }
  })

  // Silently skip — not an error, just a duplicate
  if (existing) return existing

  return prisma.notification.create({
    data: { userId, message }
  })
}

// ── getNotifications ───────────────────────────────────────────────────────

export async function getNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" }
  })
}

// ── markNotificationRead ───────────────────────────────────────────────────

export async function markNotificationRead(id: string, userId: string) {
  // Verify ownership before marking read
  const notification = await prisma.notification.findFirst({
    where: { id, userId }
  })
  if (!notification) throw new Error("Notification not found")

  return prisma.notification.update({
    where: { id },
    data: { read: true }
  })
}

// ── markAllNotificationsRead ───────────────────────────────────────────────

export async function markAllNotificationsRead(userId: string) {
  return prisma.notification.updateMany({
    where: { userId, read: false },
    data: { read: true }
  })
}