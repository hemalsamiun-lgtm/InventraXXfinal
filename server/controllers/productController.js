import Product from "../models/Product.js";
import {asyncHandler} from "../utils/asyncHandler.js";
import {writeAudit} from "../utils/audit.js";
import {parseGs1} from "../utils/gs1.js";
import StockMovement from "../models/StockMovement.js";
export const listProducts=asyncHandler(async(req,res)=>{
 const {q,warehouse,category,lowStock}=req.query; const filter={active:true};
 if(warehouse) filter.warehouse=warehouse;if(category)filter.category=category;
 if(q){const escaped=q.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");filter.$or=[{name:{$regex:escaped,$options:"i"}},{sku:{$regex:escaped,$options:"i"}}];}
 if(lowStock==="true")filter.$expr={$lte:["$quantity","$minStock"]};
 const products=await Product.find(filter).populate("category","name").populate("warehouse","name code").sort({createdAt:-1});
 res.json({count:products.length,products});
});
export const getProduct=asyncHandler(async(req,res)=>{
 const product=await Product.findById(req.params.id).populate("category","name").populate("warehouse","name code");
 if(!product)return res.status(404).json({message:"Product not found"});res.json({product});
});
export const createProduct=asyncHandler(async(req,res)=>{
 const {name,sku,warehouse,quantity=0,minStock=5,unitPrice=0,gtin,barcode,lotNumber,serialNumber,...rest}=req.body;
 const product=await Product.create({name,sku,warehouse,quantity,minStock,unitPrice,gtin,barcode,lotNumber,serialNumber,...rest,qrCode:`INV-${String(sku).toUpperCase()}`});
 if(Number(quantity)>0)await StockMovement.create({product:product._id,warehouse:product.warehouse,type:"IN",quantity:Number(quantity),note:"Opening stock",reference:"OPENING",performedBy:req.user._id});
 await writeAudit({user:req.user,action:"PRODUCT_CREATED",entity:"Product",entityId:product._id,details:{sku},req});
 res.status(201).json({product});
});
export const updateProduct=asyncHandler(async(req,res)=>{
 const allowed=["name","description","category","warehouse","minStock","unitPrice","expiryDate","gtin","barcode","lotNumber","serialNumber","active"];
 const update={};for(const key of allowed)if(req.body[key]!==undefined)update[key]=req.body[key];
 const product=await Product.findByIdAndUpdate(req.params.id,update,{new:true,runValidators:true}).populate("warehouse","name");
 if(!product)return res.status(404).json({message:"Product not found"});
 await writeAudit({user:req.user,action:"PRODUCT_UPDATED",entity:"Product",entityId:product._id,req});res.json({product});
});
export const deleteProduct=asyncHandler(async(req,res)=>{
 const product=await Product.findByIdAndUpdate(req.params.id,{active:false},{new:true});
 if(!product)return res.status(404).json({message:"Product not found"});
 await writeAudit({user:req.user,action:"PRODUCT_ARCHIVED",entity:"Product",entityId:product._id,req});res.json({message:"Product archived"});
});
export const trackQR=asyncHandler(async(req,res)=>{
 const parsed=parseGs1(req.params.code);
 const product=await Product.findOne({$or:[{qrCode:req.params.code},{sku:req.params.code},{barcode:req.params.code},...(parsed.gtin?[{gtin:parsed.gtin}]:[])],active:true}).populate("warehouse","name code").populate("category","name");
 if(!product)return res.status(404).json({message:"QR/product not found"});
 res.json({product:{id:product._id,name:product.name,sku:product.sku,quantity:product.quantity,warehouse:product.warehouse,category:product.category,expiryDate:product.expiryDate,gtin:product.gtin,barcode:product.barcode,lotNumber:product.lotNumber,serialNumber:product.serialNumber,gs1:parsed}});
});