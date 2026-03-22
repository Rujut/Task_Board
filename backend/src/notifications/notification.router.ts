import { Router } from "express"
import * as notificationController from "./notification.controller"
import { requireAuth } from "../middleware/requireAuth"

const router = Router()

// get all notifications for current user
router.get(
  "/",
  requireAuth,
  notificationController.getNotifications
)

router.patch(
  "/read-all",
  requireAuth,
  notificationController.markAllNotificationsRead
)

// mark a single notification as read
router.patch(
  "/:id/read",
  requireAuth,
  notificationController.markNotificationRead
)

export default router