import mongoose from "mongoose";
const schema=new mongoose.Schema({
 name:{type:String,required:true,trim:true},code:{type:String,required:true,unique:true,uppercase:true},
 address:{type:String,default:""},capacity:{type:Number,min:0,default:0},active:{type:Boolean,default:true}
},{timestamps:true});
schema.index({name:1});
export default mongoose.model("Warehouse",schema);