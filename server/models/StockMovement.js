import mongoose from "mongoose";
const schema=new mongoose.Schema({
 product:{type:mongoose.Schema.Types.ObjectId,ref:"Product",required:true,index:true},
 warehouse:{type:mongoose.Schema.Types.ObjectId,ref:"Warehouse",required:true},
 type:{type:String,enum:["IN","OUT","TRANSFER_IN","TRANSFER_OUT","ADJUSTMENT"],required:true},
 quantity:{type:Number,required:true,min:1},reference:{type:String,default:""},
 note:{type:String,default:""},performedBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true},
 transferGroup:{type:String,index:true}
},{timestamps:true});
schema.index({createdAt:-1});
export default mongoose.model("StockMovement",schema);