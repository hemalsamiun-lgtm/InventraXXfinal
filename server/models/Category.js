import mongoose from "mongoose";
const schema=new mongoose.Schema({name:{type:String,required:true,trim:true,unique:true},description:{type:String,default:""}},{timestamps:true});
export default mongoose.model("Category",schema);