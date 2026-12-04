import mongoose from "mongoose";
const schema=new mongoose.Schema({
 title:{type:String,required:true,trim:true},description:{type:String,default:""},
 assignedTo:{type:mongoose.Schema.Types.ObjectId,ref:"User"},
 dueDate:{type:Date},priority:{type:String,enum:["low","medium","high"],default:"medium"},
 status:{type:String,enum:["pending","in_progress","completed"],default:"pending"},
 createdBy:{type:mongoose.Schema.Types.ObjectId,ref:"User",required:true}
},{timestamps:true});
schema.index({assignedTo:1,status:1,dueDate:1});
export default mongoose.model("Task",schema);