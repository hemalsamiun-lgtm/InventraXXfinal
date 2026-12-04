import {Router} from "express";
import {body} from "express-validator";
import {listTasks,createTask,updateTask} from "../controllers/taskController.js";
import {protect,allowRoles} from "../middleware/auth.js";
const r=Router();r.use(protect);r.get("/",listTasks);
r.post("/",allowRoles("admin"),[body("title").trim().notEmpty(),body("priority").optional().isIn(["low","medium","high"])],createTask);
r.patch("/:id",updateTask);export default r;