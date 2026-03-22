import { Router } from "express"
import * as notificationController from "./notification.controller"
import { requireAuth } from "../middleware/requireAuth"

const router = Router()

// Get all notifications for current user
router.get(
  "/",
  requireAuth,
  notificationController.getNotifications
)

// FIX: read-all MUST come before /:id/read
// If /:id/read is first, Express matches "read-all" as the :id param
// and calls markNotificationRead with id="read-all", which fails
router.patch(
  "/read-all",
  requireAuth,
  notificationController.markAllNotificationsRead
)

// Mark a single notification as read
router.patch(
  "/:id/read",
  requireAuth,
  notificationController.markNotificationRead
)

export default router