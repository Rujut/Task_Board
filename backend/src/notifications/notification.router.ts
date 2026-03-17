import { Router } from "express"
import * as notificationController from "./notification.controller"
import { requireAuth } from "../middleware/requireAuth"

const router = Router()

router.get(
  "/",
  requireAuth,
  notificationController.getNotifications
)

router.patch(
  "/:id/read",
  requireAuth,
  notificationController.markNotificationRead
)

export default router