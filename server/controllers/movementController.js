import mongoose from "mongoose";
import Product from "../models/Product.js";
import StockMovement from "../models/StockMovement.js";
import {asyncHandler} from "../utils/asyncHandler.js";
import {writeAudit} from "../utils/audit.js";
import {notifyAdmins,publishAutomationEvent} from "../services/automation.js";
export const createMovement=asyncHandler(async(req,res)=>{
 const {productId,type,quantity,warehouseId,note="",reference="",direction="increase"}=req.body;
 if(req.user.role!=="admin"&&type!=="OUT")return res.status(403).json({message:"Staff can only record stock OUT"});
 if(!mongoose.isValidObjectId(productId)||!mongoose.isValidObjectId(warehouseId))return res.status(400).json({message:"Invalid product or warehouse ID"});
 if(!["IN","OUT","ADJUSTMENT"].includes(type))return res.status(400).json({message:"Use IN, OUT or ADJUSTMENT"});
 const qty=Number(quantity);if(!Number.isInteger(qty)||qty<1)return res.status(400).json({message:"Quantity must be a positive integer"});
 const session=await mongoose.startSession();
 let movement;
 try{
  await session.withTransaction(async()=>{
   const product=await Product.findOne({_id:productId,warehouse:warehouseId,active:true}).session(session);
   if(!product)throw Object.assign(new Error("Product not found in this warehouse"),{statusCode:404});
   const delta=type==="IN"?qty:type==="OUT"?-qty:(direction==="decrease"?-qty:qty);
   if((type==="OUT"||(type==="ADJUSTMENT"&&delta<0))&&product.quantity<qty)throw Object.assign(new Error("Insufficient stock"),{statusCode:409});
   product.quantity+=delta;if(product.quantity<0)throw Object.assign(new Error("Stock cannot become negative"),{statusCode:409});
   await product.save({session});
   const docs=await StockMovement.create([{product:product._id,warehouse:warehouseId,type,quantity:qty,note,reference,performedBy:req.user._id}],{session});
   movement=docs[0];
  });
 }finally{await session.endSession();}
 await writeAudit({user:req.user,action:`STOCK_${type}`,entity:"StockMovement",entityId:movement._id,details:{productId,quantity:qty},req});
 const updatedProduct=await Product.findById(productId).select("name sku quantity minStock");
 await publishAutomationEvent({eventKey:`stock-movement-${movement._id}`,event:"inventory.stock-movement",data:{movementId:String(movement._id),productId:String(productId),type,quantity:qty,warehouseId:String(warehouseId),actorId:String(req.user._id)}});
 if(updatedProduct && updatedProduct.quantity<=updatedProduct.minStock) await notifyAdmins({type:"low_stock",title:`Low stock: ${updatedProduct.name}`,message:`${updatedProduct.name} (${updatedProduct.sku}) has ${updatedProduct.quantity} units remaining; minimum stock is ${updatedProduct.minStock}.`,metadata:{productId:String(productId),sku:updatedProduct.sku},dedupeKey:`low-stock-${productId}-${new Date().toISOString().slice(0,10)}`});
 res.status(201).json({movement});
});
export const transferStock=asyncHandler(async(req,res)=>{
 const {productId,fromWarehouseId,toWarehouseId,quantity,note=""}=req.body;
 const qty=Number(quantity);if(!Number.isInteger(qty)||qty<1)return res.status(400).json({message:"Quantity must be positive"});
 if(fromWarehouseId===toWarehouseId)return res.status(400).json({message:"Choose two different warehouses"});
 const session=await mongoose.startSession();let transferId=new mongoose.Types.ObjectId().toString();let movements=[];
 try{await session.withTransaction(async()=>{
  const selected=await Product.findById(productId).session(session);
  if(!selected)throw Object.assign(new Error("Product not found"),{statusCode:404});
  const rootSku=selected.sourceSku||selected.sku;
  const source=await Product.findOne({_id:selected._id,warehouse:fromWarehouseId,active:true}).session(session);
  if(!source)throw Object.assign(new Error("Source product not found"),{statusCode:404});
  if(source.quantity<qty)throw Object.assign(new Error("Insufficient source stock"),{statusCode:409});
  let target=await Product.findOne({$or:[{sku:rootSku},{sourceSku:rootSku}],warehouse:toWarehouseId,active:true}).session(session);
  source.quantity-=qty;await source.save({session});
  if(target){target.quantity+=qty;await target.save({session});}
  else {const [created]=await Product.create([{name:source.name,sku:`${rootSku}-${String(toWarehouseId).slice(-4)}`,sourceSku:rootSku,description:source.description,category:source.category,warehouse:toWarehouseId,quantity:qty,minStock:source.minStock,unitPrice:source.unitPrice}],{session});target=created;}
  movements=await StockMovement.create([
   {product:source._id,warehouse:fromWarehouseId,type:"TRANSFER_OUT",quantity:qty,note,performedBy:req.user._id,transferGroup:transferId},
   {product:target._id,warehouse:toWarehouseId,type:"TRANSFER_IN",quantity:qty,note,performedBy:req.user._id,transferGroup:transferId}
  ],{session});
 });}finally{await session.endSession();}
 await writeAudit({user:req.user,action:"STOCK_TRANSFER",entity:"StockMovement",entityId:transferId,details:{productId,quantity:qty,fromWarehouseId,toWarehouseId},req});
 await publishAutomationEvent({eventKey:`stock-transfer-${transferId}`,event:"inventory.stock-transfer",data:{transferId,productId,quantity:qty,fromWarehouseId,toWarehouseId,actorId:String(req.user._id)}});
 res.status(201).json({transferId,movements});
});
export const listMovements=asyncHandler(async(req,res)=>{
 const filter={};if(req.query.productId)filter.product=req.query.productId;if(req.query.warehouseId)filter.warehouse=req.query.warehouseId;
 const movements=await StockMovement.find(filter).populate("product","name sku").populate("warehouse","name").populate("performedBy","name").sort({createdAt:-1}).limit(200);
 res.json({movements});
});