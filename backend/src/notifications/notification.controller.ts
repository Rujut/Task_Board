import { Request, Response, NextFunction } from "express"
import * as notificationService from "./notification.service"

export async function getNotifications(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user!.userId
    const notifications = await notificationService.getNotifications(userId)
    res.json(notifications)
  } catch (err) {
    next(err)
  }
}

export async function markNotificationRead(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const { id } = req.params as { id: string }
    const userId = req.user!.userId
    const notification = await notificationService.markNotificationRead(id, userId)
    res.json(notification)
  } catch (err) {
    next(err)
  }
}

// FIX: added — handles PATCH /notifications/read-all
export async function markAllNotificationsRead(
  req: Request,
  res: Response,
  next: NextFunction
) {
  try {
    const userId = req.user!.userId
    await notificationService.markAllNotificationsRead(userId)
    res.json({ message: "All notifications marked as read" })
  } catch (err) {
    next(err)
  }
}