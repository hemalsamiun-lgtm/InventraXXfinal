import {Router} from "express";
import {body} from "express-validator";
import {createMovement,transferStock,listMovements} from "../controllers/movementController.js";
import {protect,allowRoles} from "../middleware/auth.js";
const r=Router();r.use(protect);r.get("/",listMovements);
r.post("/",[body("productId").isMongoId(),body("warehouseId").isMongoId(),body("type").isIn(["IN","OUT","ADJUSTMENT"]),body("quantity").isInt({min:1})],createMovement);
r.post("/transfer",allowRoles("admin"),[body("productId").isMongoId(),body("fromWarehouseId").isMongoId(),body("toWarehouseId").isMongoId(),body("quantity").isInt({min:1})],transferStock);
export default r;