import Product from "../models/Product.js";
import Warehouse from "../models/Warehouse.js";
import StockMovement from "../models/StockMovement.js";
import Task from "../models/Task.js";
import AuditLog from "../models/AuditLog.js";
import {asyncHandler} from "../utils/asyncHandler.js";
export const dashboard=asyncHandler(async(req,res)=>{
 const [productCount,stock,lowStock,warehouseCount,pendingTasks,recentMovements]=await Promise.all([
  Product.countDocuments({active:true}),Product.aggregate([{$match:{active:true}},{$group:{_id:null,total:{$sum:"$quantity"},value:{$sum:{$multiply:["$quantity","$unitPrice"]}}}}]),
  Product.countDocuments({active:true,$expr:{$lte:["$quantity","$minStock"]}}),Warehouse.countDocuments({active:true}),
  Task.countDocuments({status:{$ne:"completed"},...(req.user.role==="staff"?{assignedTo:req.user._id}:{})}),
  StockMovement.find().populate("product","name sku").populate("warehouse","name").sort({createdAt:-1}).limit(8)
 ]);
 res.json({stats:{productCount,totalUnits:stock[0]?.total||0,stockValue:stock[0]?.value||0,lowStock,warehouseCount,pendingTasks},recentMovements});
});
export const alerts=asyncHandler(async(req,res)=>{
 const now=new Date(),inDays=new Date(Date.now()+30*86400000);
 const [lowStock,expiring]=await Promise.all([
  Product.find({active:true,$expr:{$lte:["$quantity","$minStock"]}}).populate("warehouse","name"),
  Product.find({active:true,expiryDate:{$gte:now,$lte:inDays}}).populate("warehouse","name")
 ]);
 res.json({lowStock,expiring});
});
export const auditLogs=asyncHandler(async(req,res)=>{
 const logs=await AuditLog.find().populate("user","name email").sort({createdAt:-1}).limit(250);res.json({logs});
});