import Warehouse from "../models/Warehouse.js";
import {asyncHandler} from "../utils/asyncHandler.js";
import {writeAudit} from "../utils/audit.js";
export const listWarehouses=asyncHandler(async(req,res)=>{const warehouses=await Warehouse.find({active:true}).sort({name:1});res.json({warehouses});});
export const createWarehouse=asyncHandler(async(req,res)=>{const warehouse=await Warehouse.create(req.body);await writeAudit({user:req.user,action:"WAREHOUSE_CREATED",entity:"Warehouse",entityId:warehouse._id,req});res.status(201).json({warehouse});});
export const updateWarehouse=asyncHandler(async(req,res)=>{const warehouse=await Warehouse.findByIdAndUpdate(req.params.id,req.body,{new:true,runValidators:true});if(!warehouse)return res.status(404).json({message:"Warehouse not found"});res.json({warehouse});});