import prisma from "../config/prisma"
import { AppError } from "../utils/errors"
import { createNotification } from "../notifications/notification.service"

// ── Audit logging ──────────────────────────────────────────────────────────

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

// ── Lifecycle timestamp helper ─────────────────────────────────────────────

function deriveTimestamps(columnName: string): {
  resolvedAt?: Date | null
  closedAt?: Date | null
} {
  const name = columnName.toLowerCase()
  const now  = new Date()
  if (name === 'done' || name === 'closed') {
    return { resolvedAt: now, closedAt: now }
  }
  if (name === 'review' || name === 'resolved') {
    return { resolvedAt: now, closedAt: null }
  }
  return { resolvedAt: null, closedAt: null }
}

// ── Notification helpers ───────────────────────────────────────────────────

// Returns all Project Admin + Global Admin userIds for a project, excluding actor
async function getAdminUserIds(projectId: string, excludeUserId: string): Promise<string[]> {
  const projectAdmins = await prisma.projectMember.findMany({
    where: { projectId, role: "PROJECT_ADMIN" },
    select: { userId: true }
  })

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

// Sends notifications to a list of userIds, skipping already-notified ones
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

// ── Resolve user name from id ──────────────────────────────────────────────

async function resolveUserName(userId: string | null | undefined): Promise<string> {
  if (!userId) return "Unassigned"
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, email: true }
  })
  return user?.name || user?.email || "Unknown"
}

// ── Story status derivation ────────────────────────────────────────────────

async function syncStoryStatus(storyId: string): Promise<void> {
  const story = await prisma.issue.findUnique({
    where: { id: storyId },
    include: { children: true }
  })
  if (!story || story.type !== "STORY" || story.children.length === 0) return

  const statuses = story.children.map((c) => c.status)
  let derived: string

  if (statuses.every((s) => s === "DONE")) {
    derived = "DONE"
  } else if (statuses.some((s) => s === "IN_PROGRESS" || s === "REVIEW")) {
    derived = "IN_PROGRESS"
  } else {
    derived = "TO_DO"
  }

  if (derived !== story.status) {
    await prisma.issue.update({
      where: { id: storyId },
      data: { status: derived }
    })
    await createAuditLog(storyId, "STATUS_CHANGED", story.status, derived)
  }
}

// ── createIssue ────────────────────────────────────────────────────────────

export async function createIssue(
  title: string,
  description: string,
  columnId: string,
  reporterId: string,
  type: string = "TASK"
) {
  const column = await prisma.column.findUnique({ where: { id: columnId } })
  if (!column) throw new AppError(404, "Column not found")

  const initialStatus = column.name.toUpperCase().replace(/ /g, "_")

  const issue = await prisma.issue.create({
    data: {
      title,
      description,
      columnId,
      reporterId,
      type: type.toUpperCase(),
      status: initialStatus,
      priority: "MEDIUM"
    }
  })

  await createAuditLog(issue.id, "ISSUE_CREATED", undefined, issue.title)
  return issue
}

// ── updateIssue ────────────────────────────────────────────────────────────

export async function updateIssue(
  id: string,
  actorId: string,
  title?: string,
  description?: string,
  priority?: string,
  dueDate?: Date | null,
  type?: string,
  assigneeId?: string
) {
  const existing = await prisma.issue.findUnique({
    where: { id },
    include: { column: { include: { board: true } } }
  })
  if (!existing) throw new AppError(404, "Issue not found")

  const data: Record<string, unknown> = {}
  if (title       !== undefined) data.title       = title
  if (description !== undefined) data.description = description
  if (priority    !== undefined) data.priority    = priority
  if (type        !== undefined) data.type        = type
  if (assigneeId  !== undefined) data.assigneeId  = assigneeId === "" ? null : assigneeId
  if (dueDate     !== undefined) data.dueDate     = dueDate ? new Date(dueDate) : null

  const issue = await prisma.issue.update({ where: { id }, data })

  if (priority !== undefined && existing.priority !== priority) {
    await createAuditLog(id, "PRIORITY_CHANGED", existing.priority, priority)
  }

  if (assigneeId !== undefined && existing.assigneeId !== assigneeId) {
    const oldName = await resolveUserName(existing.assigneeId)
    const newName = await resolveUserName(assigneeId || null)
    await createAuditLog(id, "ASSIGNEE_CHANGED", oldName, newName)

    const projectId    = existing.column.board.projectId
    const notifiedIds  = new Set<string>([actorId])

    // Notify new assignee — "You were assigned"
    if (assigneeId && assigneeId !== actorId) {
      await createNotification(assigneeId, `You were assigned to: ${existing.title}`)
      notifiedIds.add(assigneeId)
    }

    // Notify old assignee — "You were removed"
    if (existing.assigneeId && existing.assigneeId !== actorId && !notifiedIds.has(existing.assigneeId)) {
      await createNotification(existing.assigneeId, `You were removed from: ${existing.title}`)
      notifiedIds.add(existing.assigneeId)
    }

    // Notify reporter
    if (existing.reporterId && !notifiedIds.has(existing.reporterId)) {
      await createNotification(existing.reporterId, `Assignee changed on: ${existing.title}`)
      notifiedIds.add(existing.reporterId)
    }

    // Notify Project Admins + Global Admins
    const adminIds = await getAdminUserIds(projectId, actorId)
    await notifyUsers(adminIds, `Assignee changed on: ${existing.title}`, notifiedIds)
  }

  if (existing.parentId) {
    await syncStoryStatus(existing.parentId)
  }

  return issue
}

// ── deleteIssue ────────────────────────────────────────────────────────────

export async function deleteIssue(id: string) {
  const issue = await prisma.issue.findUnique({
    where: { id },
    include: { children: true }
  })
  if (!issue) throw new AppError(404, "Issue not found")

  for (const child of issue.children) {
    await deleteIssue(child.id)
  }

  return prisma.$transaction([
    prisma.comment.deleteMany({ where: { issueId: id } }),
    prisma.auditLog.deleteMany({ where: { issueId: id } }),
    prisma.issue.deleteMany({ where: { id } })
  ])
}

// ── moveIssue ──────────────────────────────────────────────────────────────

export async function moveIssue(id: string, columnId: string, actorId: string) {
  const issue = await prisma.issue.findUnique({
    where: { id },
    include: { column: { include: { board: true } } }
  })
  if (!issue) throw new AppError(404, "Issue not found")

  if (issue.type === "STORY") {
    throw new AppError(
      400,
      "Stories cannot be moved directly — their status is derived from their children's progress"
    )
  }

  const targetColumn = await prisma.column.findUnique({ where: { id: columnId } })
  if (!targetColumn) throw new AppError(404, "Column not found")

  if (targetColumn.wipLimit !== null && targetColumn.wipLimit !== undefined) {
    const currentCount = await prisma.issue.count({ where: { columnId } })
    if (currentCount >= targetColumn.wipLimit) {
      throw new AppError(
        400,
        `WIP limit reached: "${targetColumn.name}" allows max ${targetColumn.wipLimit} tasks`
      )
    }
  }

  const allColumns = await prisma.column.findMany({
    where: { boardId: targetColumn.boardId },
    orderBy: { position: "asc" }
  })
  const currentIndex = allColumns.findIndex((c) => c.id === issue.columnId)
  const targetIndex  = allColumns.findIndex((c) => c.id === targetColumn.id)

  if (Math.abs(targetIndex - currentIndex) > 1) {
    throw new AppError(400, "Invalid move: tasks can only move to the next or previous column")
  }

  const newStatus           = targetColumn.name.toUpperCase().replace(/ /g, "_")
  const lifecycleTimestamps = deriveTimestamps(targetColumn.name)

  const updated = await prisma.issue.update({
    where: { id },
    data: { columnId, status: newStatus, ...lifecycleTimestamps }
  })

  await createAuditLog(id, "STATUS_CHANGED", issue.column.name, targetColumn.name)

  // Notify everyone relevant about status change
  const projectId   = issue.column.board.projectId
  const message     = `Status changed to "${targetColumn.name}" on: ${issue.title}`
  const notifiedIds = new Set<string>([actorId])

  // Notify assignee
  if (updated.assigneeId && !notifiedIds.has(updated.assigneeId)) {
    await createNotification(updated.assigneeId, message)
    notifiedIds.add(updated.assigneeId)
  }

  // Notify reporter
  if (issue.reporterId && !notifiedIds.has(issue.reporterId)) {
    await createNotification(issue.reporterId, message)
    notifiedIds.add(issue.reporterId)
  }

  // Notify Project Admins + Global Admins
  const adminIds = await getAdminUserIds(projectId, actorId)
  await notifyUsers(adminIds, message, notifiedIds)

  if (updated.parentId) {
    await syncStoryStatus(updated.parentId)
  }

  return updated
}

// ── assignIssue ────────────────────────────────────────────────────────────

export async function assignIssue(id: string, assigneeId: string, actorId: string) {
  const issue = await prisma.issue.findUnique({
    where: { id },
    include: { column: { include: { board: true } } }
  })
  if (!issue) throw new AppError(404, "Issue not found")

  const updated = await prisma.issue.update({
    where: { id },
    data: { assigneeId }
  })

  const projectId   = issue.column.board.projectId
  const notifiedIds = new Set<string>([actorId])

  // Notify new assignee
  if (assigneeId && assigneeId !== actorId) {
    await createNotification(assigneeId, `You were assigned to: ${issue.title}`)
    notifiedIds.add(assigneeId)
  }

  // Notify old assignee — "You were removed"
  if (issue.assigneeId && issue.assigneeId !== actorId && !notifiedIds.has(issue.assigneeId)) {
    await createNotification(issue.assigneeId, `You were removed from: ${issue.title}`)
    notifiedIds.add(issue.assigneeId)
  }

  // Notify reporter
  if (issue.reporterId && !notifiedIds.has(issue.reporterId)) {
    await createNotification(issue.reporterId, `Assignee changed on: ${issue.title}`)
    notifiedIds.add(issue.reporterId)
  }

  // Notify Project Admins + Global Admins
  const adminIds = await getAdminUserIds(projectId, actorId)
  await notifyUsers(adminIds, `Assignee changed on: ${issue.title}`, notifiedIds)

  // Audit log with names
  const oldName = await resolveUserName(issue.assigneeId)
  const newName = await resolveUserName(assigneeId)
  await createAuditLog(id, "ASSIGNEE_CHANGED", oldName, newName)

  return updated
}

// ── createSubtask ──────────────────────────────────────────────────────────

export async function createSubtask(
  parentId: string,
  title: string,
  reporterId: string,
  columnId: string
) {
  const parent = await prisma.issue.findUnique({ where: { id: parentId } })
  if (!parent) throw new AppError(404, "Parent issue not found")

  if (parent.type !== "STORY") {
    throw new AppError(400, "Subtasks can only be added to a Story")
  }

  const column = await prisma.column.findUnique({ where: { id: columnId } })
  if (!column) throw new AppError(404, "Column not found")

  const initialStatus = column.name.toUpperCase().replace(/ /g, "_")

  const subtask = await prisma.issue.create({
    data: {
      title,
      parentId,
      reporterId,
      columnId,
      type: "TASK",
      status: initialStatus,
      priority: "MEDIUM"
    }
  })

  await syncStoryStatus(parentId)

  return subtask
}