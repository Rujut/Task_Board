import prisma from "../config/prisma"
import { createNotification } from "../notifications/notification.service"

// ── Audit helper ───────────────────────────────────────────────────────────

async function createAuditLog(
  issueId: string,
  action: string,
  oldValue?: string,
  newValue?: string
) {
  await prisma.auditLog.create({
    data: { issueId, action, oldValue, newValue }
  })
}

// ── Notification helper ────────────────────────────────────────────────────
// Fetches all Project Admins + Global Admins for a project.
// Returns their userIds, excluding the actor.

async function getAdminUserIds(projectId: string, excludeUserId: string): Promise<string[]> {
  // Project Admins
  const projectAdmins = await prisma.projectMember.findMany({
    where: { projectId, role: "PROJECT_ADMIN" },
    select: { userId: true }
  })

  // Global Admins
  const globalAdmins = await prisma.user.findMany({
    where: { role: "GLOBAL_ADMIN" },
    select: { id: true }
  })

  const ids = new Set<string>([
    ...projectAdmins.map((m) => m.userId),
    ...globalAdmins.map((u) => u.id),
  ])

  ids.delete(excludeUserId)
  return [...ids]
}

// Sends a notification to a set of userIds, skipping already-notified ones
async function notifyUsers(
  userIds: string[],
  message: string,
  alreadyNotified: Set<string>
) {
  for (const uid of userIds) {
    if (!alreadyNotified.has(uid)) {
      await createNotification(uid, message)
      alreadyNotified.add(uid)
    }
  }
}

// ── @mention parser ────────────────────────────────────────────────────────

async function notifyMentions(
  content: string,
  issueTitle: string,
  authorId: string,
  projectId: string,
  reporterId: string,
  assigneeId: string | null
): Promise<Set<string>> {
  const notifiedIds = new Set<string>([authorId])
  const handles = content.match(/@(\w+)/g)
  if (!handles) return notifiedIds

  const names = [...new Set(handles.map((h) => h.slice(1)))]

  for (const name of names) {
    const user = await prisma.user.findFirst({
      where: { name: { equals: name, mode: 'insensitive' } }
    })
    if (user && !notifiedIds.has(user.id)) {
      // Mentioned user gets a special "you were mentioned" message
      await createNotification(
        user.id,
        `You were mentioned in a comment on: ${issueTitle}`
      )
      notifiedIds.add(user.id)
    }
  }

  return notifiedIds
}

// ── Service functions ──────────────────────────────────────────────────────

export async function createComment(
  content: string,
  issueId: string,
  userId: string
) {
  const issue = await prisma.issue.findUnique({
    where: { id: issueId },
    include: { column: { include: { board: true } } }
  })
  if (!issue) throw new Error("Issue not found")

  const comment = await prisma.comment.create({
    data: { content, issueId, userId },
    include: { user: true }
  })

  await createAuditLog(issueId, "COMMENT_ADDED", undefined, content)

  const projectId = issue.column.board.projectId
  const message   = `New comment added to: ${issue.title}`

  // Step 1 — notify mentioned users first (they get a special message)
  // Returns set of already-notified IDs including actor and mentioned users
  const notifiedIds = await notifyMentions(
    content,
    issue.title,
    userId,
    projectId,
    issue.reporterId,
    issue.assigneeId
  )

  // Step 2 — notify reporter (if not already notified)
  if (issue.reporterId && !notifiedIds.has(issue.reporterId)) {
    await createNotification(issue.reporterId, message)
    notifiedIds.add(issue.reporterId)
  }

  // Step 3 — notify assignee (if not already notified)
  if (issue.assigneeId && !notifiedIds.has(issue.assigneeId)) {
    await createNotification(issue.assigneeId, message)
    notifiedIds.add(issue.assigneeId)
  }

  // Step 4 — notify all Project Admins + Global Admins (excluding actor + already notified)
  const adminIds = await getAdminUserIds(projectId, userId)
  await notifyUsers(adminIds, message, notifiedIds)

  return comment
}

export async function getComments(issueId: string) {
  return prisma.comment.findMany({
    where: { issueId },
    orderBy: { createdAt: "asc" },
    include: { user: true }
  })
}

export async function updateComment(
  id: string,
  content: string,
  userId: string
) {
  const comment = await prisma.comment.findUnique({ where: { id } })
  if (!comment) throw new Error("Comment not found")
  if (comment.userId !== userId) throw new Error("You can only edit your own comments")

  const updated = await prisma.comment.update({
    where: { id },
    data: { content }
  })

  await createAuditLog(comment.issueId, "COMMENT_EDITED", comment.content, content)

  return updated
}

export async function deleteComment(id: string, userId: string) {
  const comment = await prisma.comment.findUnique({ where: { id } })
  if (!comment) throw new Error("Comment not found")
  if (comment.userId !== userId) throw new Error("You can only delete your own comments")

  await prisma.comment.delete({ where: { id } })

  await createAuditLog(comment.issueId, "COMMENT_DELETED", comment.content, undefined)
}