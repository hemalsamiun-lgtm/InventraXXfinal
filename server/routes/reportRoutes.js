import {Router} from "express";
import {dashboard,alerts,auditLogs} from "../controllers/reportController.js";
import {protect,allowRoles} from "../middleware/auth.js";
const r=Router();r.use(protect);r.get("/dashboard",dashboard);r.get("/alerts",alerts);r.get("/audit-logs",allowRoles("admin"),auditLogs);export default r;