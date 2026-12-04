import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { listNotifications, markNotificationRead, markAllNotificationsRead } from "../controllers/notificationController.js";
const r = Router();
r.use(protect);
r.get("/", listNotifications);
r.patch("/read-all", markAllNotificationsRead);
r.patch("/:id/read", markNotificationRead);
export default r;
