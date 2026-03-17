import prisma from "../config/prisma"
import { AppError } from "../utils/errors"
import { createNotification } from "../notifications/notification.service"

async function createAuditLog(
  issueId: string,
  action: string,
  oldValue?: string,
  newValue?: string
) {

  await prisma.auditLog.create({
    data: {
      issueId,
      action,
      oldValue,
      newValue
    }
  })

}

export async function createIssue(
  title: string,
  description: string,
  columnId: string,
  reporterId: string
) {

  const column = await prisma.column.findUnique({
    where: { id: columnId }
  })

  if (!column) {
    throw new Error("Column not found")
  }

  const issue = await prisma.issue.create({
    data: {
      title,
      description,
      columnId,
      reporterId,
      type: "TASK",
      status: "OPEN",
      priority: "MEDIUM"
    }
  })
  await createAuditLog(
    issue.id,
    "ISSUE_CREATED",
    undefined,
    issue.title
  )
  return issue
}

export async function getIssues(columnId: string) {
  return prisma.issue.findMany({
    where: { columnId },
    include: {
      reporter: true,
      assignee: true,
      comments: true
    }
  })
}

export async function updateIssue(
  id: string,
  title: string,
  description: string,
  priority: string,
  dueDate: Date
) {
  const existing = await prisma.issue.findUnique({
    where: { id }
  })

  if (!existing) {
    throw new Error("Issue not found")
  }

  const issue = await prisma.issue.update({
    where: { id },
    data: {
      title,
      description,
      priority
    }
  })

  if (existing.priority !== priority) {
    await createAuditLog(
      id,
      "PRIORITY_CHANGED",
      existing.priority,
      priority
    )
  }

  return issue
}

export async function deleteIssue(id: string) {
  const issue = await prisma.issue.findUnique({
    where:{id}
  })

  if(!issue) {throw new Error("Issue not found")}

  return prisma.$transaction([
    prisma.comment.deleteMany({
      where:{issueId:id}
    }),
    prisma.auditLog.deleteMany({
      where:{issueId:id}
    }),
    prisma.issue.deleteMany({
      where:{id}
    })
  ])
}

export async function moveIssue(id: string, columnId: string) {

  // 1️⃣ Get issue
  const issue = await prisma.issue.findUnique({
    where: { id },
    include: {
      column: true
    }
  })

  if (!issue) {
    throw new Error("Issue not found")
  }

  // 2️⃣ Get target column
  const targetColumn = await prisma.column.findUnique({
    where: { id: columnId }
  })

  if (!targetColumn) {
    throw new Error("Column not found")
  }

  const currentPosition = issue.column.position
  const targetPosition = targetColumn.position

  // 3️⃣ Workflow validation
  if (Math.abs(targetPosition - currentPosition) > 1) {
    throw new Error("Invalid workflow transition")
  }

  // 4️⃣ WIP limit check
  const issueCount = await prisma.issue.count({
    where: { columnId }
  })

  if (targetColumn.wipLimit && issueCount >= targetColumn.wipLimit) {
    throw new Error("WIP limit reached for this column")
  }

  // 5️⃣ Update issue
  const updated = await prisma.issue.update({
    where: { id },
    data: {
      columnId
    }
  })
  await createAuditLog(
    id,
    "ISSUE_MOVED",
    issue.column.name,
    targetColumn.name
  )
  return updated
}

export async function assignIssue(
  id: string,
  assigneeId: string
) {

  const issue = await prisma.issue.findUnique({
    where: { id }
  })

  const updated = await prisma.issue.update({
    where: { id },
    data: {
      assigneeId
    }
  })

  await createNotification(
    assigneeId,
    `You were assigned issue: ${issue?.title}`
  )
  
  await createAuditLog(
    id,
    "ASSIGNEE_CHANGED",
    issue?.assigneeId ?? "none",
    assigneeId

  )
  return updated
}

export async function createSubtask(
  parentId: string,
  title: string,
  reporterId: string,
  columnId: string
) {

  return prisma.issue.create({
    data: {
      title,
      parentId,
      reporterId,
      columnId,
      type: "TASK",
      status: "OPEN",
      priority: "MEDIUM"
    }
  })

}