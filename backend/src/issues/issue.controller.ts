import { Request, Response } from "express"
import * as issueService from "./issue.service"
import prisma from "../config/prisma"

export async function createIssue(req: Request, res: Response) {

  const { title, description, columnId } = req.body
  const reporterId = req.user!.userId

  if (!title || !columnId) {
    return res.status(400).json({
      message: "title and columnId required"
    })
  }

  const issue = await issueService.createIssue(
    title,
    description,
    columnId,
    reporterId
  )

  res.status(201).json(issue)
}

export async function getIssues(columnId: string) {
  return prisma.issue.findMany({
    where: { columnId },
    orderBy: { createdAt: "asc" },
    include: {
      reporter: true,
      assignee: true,
      comments: true
    }
  })
}

export async function updateIssue(req: Request, res: Response) {

  const { id } = req.params as { id: string }
  const { title, description, priority, dueDate } = req.body

  const issue = await issueService.updateIssue(
    id,
    title,
    description,
    priority,
    dueDate
  )

  res.json(issue)
}

export async function deleteIssue(req: Request, res: Response) {

  const { id } = req.params as { id: string }

  await issueService.deleteIssue(id)

  res.json({ message: "Issue deleted" })
}

export async function moveIssue(req: Request, res: Response) {

  const { id } = req.params as { id: string }
  const { columnId } = req.body

  const issue = await issueService.moveIssue(id, columnId)

  res.json(issue)
}

export async function assignIssue(req: Request, res: Response) {

  const { id } = req.params as { id: string }
  const { assigneeId } = req.body

  const issue = await issueService.assignIssue(id, assigneeId)

  res.json(issue)
}

export async function createSubtask(req: Request, res: Response) {

  const { id } = req.params as { id: string }
  const { title, columnId } = req.body
  const reporterId = req.user!.userId

  const issue = await issueService.createSubtask(
    id,
    title,
    reporterId,
    columnId
  )

  res.json(issue)
}