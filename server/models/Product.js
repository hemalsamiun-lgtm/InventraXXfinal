import mongoose from "mongoose";
const schema=new mongoose.Schema({
 name:{type:String,required:true,trim:true,index:true},sku:{type:String,required:true,unique:true,uppercase:true,trim:true},
 sourceSku:{type:String,uppercase:true,trim:true,index:true},
 gtin:{type:String,trim:true,index:true,sparse:true},
 barcode:{type:String,trim:true,index:true,sparse:true},
 lotNumber:{type:String,trim:true,default:""},
 serialNumber:{type:String,trim:true,default:""},
 description:{type:String,default:""},category:{type:mongoose.Schema.Types.ObjectId,ref:"Category"},
 warehouse:{type:mongoose.Schema.Types.ObjectId,ref:"Warehouse",required:true,index:true},
 quantity:{type:Number,default:0,min:0},minStock:{type:Number,default:5,min:0},
 unitPrice:{type:Number,default:0,min:0},expiryDate:{type:Date,default:null},
 qrCode:{type:String,unique:true,sparse:true},active:{type:Boolean,default:true}
},{timestamps:true});
schema.index({name:"text",sku:"text"});
schema.index({warehouse:1,quantity:1});
export default mongoose.model("Product",schema);