import {Router} from "express";
import {body} from "express-validator";
import {listWarehouses,createWarehouse,updateWarehouse} from "../controllers/warehouseController.js";
import {protect,allowRoles} from "../middleware/auth.js";
const r=Router();r.use(protect);r.get("/",listWarehouses);
r.post("/",allowRoles("admin"),[body("name").trim().notEmpty(),body("code").trim().notEmpty()],createWarehouse);
r.patch("/:id",allowRoles("admin"),updateWarehouse);export default r;