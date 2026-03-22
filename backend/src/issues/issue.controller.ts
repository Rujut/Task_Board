import {Request, Response, NextFunction} from "express"
import * as issueService from "./issue.service"
import prisma from "../config/prisma"
import {AppError} from "../utils/errors"

export async function createIssue(req: Request, res: Response, next: NextFunction) {
  try {
    const {title, description, columnId, type} = req.body
    const reporterId = (req as any).user?.userId
    if (!title || !columnId) {
      return res.status(400).json({ message: "title and columnId required" })
    }
    const issue = await issueService.createIssue(
      title,
      description,
      columnId,
      reporterId,
      type
    )
    res.status(201).json(issue)
  } catch (err) {
    next(err)
  }
}

export async function getIssues(req: Request, res: Response, next: NextFunction) {
  try {
    const columnId = req.query.columnId as string
    const issues = await prisma.issue.findMany({
      where: { columnId },
      orderBy: { createdAt: "asc" },
      include: {
        reporter: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        comments: true,
        children: {
          select: { id: true, title: true, status: true, type: true, priority: true }
        }
      }
    })
    res.json(issues)
  } catch (err) {
    next(err)
  }
}

export async function getIssueById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const issue = await prisma.issue.findUnique({
      where: { id },
      include: {
        reporter: { select: { id: true, name: true, email: true } },
        assignee: { select: { id: true, name: true, email: true } },
        children: {
          select: { id: true, title: true, status: true, type: true, priority: true }
        }
      }
    })
    if (!issue) throw new AppError(404, "Issue not found")
    res.json(issue)
  } catch (err) {
    next(err)
  }
}

export async function updateIssue(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { title, description, priority, dueDate, type, assigneeId } = req.body
    const actorId = (req as any).user?.userId
    const issue = await issueService.updateIssue(
      id,
      actorId,
      title,
      description,
      priority,
      dueDate,
      type,
      assigneeId
    )
    res.json(issue)
  } catch (err) {
    next(err)
  }
}

export async function deleteIssue(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    await issueService.deleteIssue(id)
    res.json({ message: "Issue deleted" })
  } catch (err) {
    next(err)
  }
}

export async function moveIssue(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { columnId } = req.body
    const actorId = (req as any).user?.userId
    const issue = await issueService.moveIssue(id, columnId, actorId)
    res.json(issue)
  } catch (err) {
    next(err)
  }
}

export async function assignIssue(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { assigneeId } = req.body
    const actorId = (req as any).user?.userId
    const issue = await issueService.assignIssue(id, assigneeId, actorId)
    res.json(issue)
  } catch (err) {
    next(err)
  }
}

export async function createSubtask(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const { title, columnId } = req.body
    const reporterId = (req as any).user?.userId
    const issue = await issueService.createSubtask(id, title, reporterId, columnId)
    res.json(issue)
  } catch (err) {
    next(err)
  }
}

export async function getSubtasks(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params as { id: string }
    const subtasks = await prisma.issue.findMany({
      where: { parentId: id },
      orderBy: { createdAt: "asc" },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        reporter: { select: { id: true, name: true, email: true } },
      }
    })
    res.json(subtasks)
  } catch (err) {
    next(err)
  }
}
// returns all issues assigned to the current user within a project,
// across all boards and columns, used by the "My Tasks" tab in ProjectView
export async function getMyTasks(req: Request, res: Response, next: NextFunction) {
  try {
    const userId    = (req as any).user?.userId
    const projectId = req.query.projectId as string
    if (!projectId) {
      return res.status(400).json({ message: "projectId required" })
    }
    // find all columns that belong to boards in this project
    const boards = await prisma.board.findMany({
      where: { projectId },
      select: { id: true }
    })
    const boardIds = boards.map((b) => b.id)
    const columns = await prisma.column.findMany({
      where: { boardId: { in: boardIds } },
      select: { id: true }
    })
    const columnIds = columns.map((c) => c.id)
    const issues = await prisma.issue.findMany({
      where: {
        assigneeId: userId,
        columnId: { in: columnIds },
      },
      orderBy: { updatedAt: "desc" },
      include: {
        column:   {select: {id: true, name: true} },
        assignee: {select: {id: true, name: true, email: true} },
        reporter: {select: {id: true, name: true, email: true} },
      }
    })
    res.json(issues)
  } catch (err) {
    next(err)
  }
}