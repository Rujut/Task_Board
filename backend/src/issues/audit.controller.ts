import { Request, Response, NextFunction } from "express"
import prisma from "../config/prisma"

export async function getAuditLogs(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const issueId = req.params.issueId as string

    if (!issueId) {
      return res.status(400).json({
        message: "issueId required"
      })
    }

    const logs = await prisma.auditLog.findMany({
      where: {
        issueId: issueId
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    res.json(logs)

  } catch (err) {
    next(err)
  }
}