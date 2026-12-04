import {Router} from "express";
import {body} from "express-validator";
import {listProducts,getProduct,createProduct,updateProduct,deleteProduct,trackQR} from "../controllers/productController.js";
import {protect,allowRoles} from "../middleware/auth.js";
const r=Router();r.use(protect);
r.get("/",listProducts);r.get("/track/:code",trackQR);r.get("/:id",getProduct);
r.post("/",allowRoles("admin"),[body("name").trim().notEmpty(),body("sku").trim().notEmpty(),body("warehouse").isMongoId(),body("quantity").optional().isInt({min:0}),body("minStock").optional().isInt({min:0}),body("unitPrice").optional().isFloat({min:0})],createProduct);
r.patch("/:id",allowRoles("admin"),updateProduct);r.delete("/:id",allowRoles("admin"),deleteProduct);
export default r;