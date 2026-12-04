import mongoose from "mongoose";
const userSchema=new mongoose.Schema({
  name:{type:String,required:true,trim:true,maxlength:100},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  password:{type:String,required:true,select:false},
  role:{type:String,enum:["admin","staff"],default:"staff"},
  phoneNumber:{type:String,trim:true,default:""},
  active:{type:Boolean,default:true},
  twoFactorEnabled:{type:Boolean,default:false},
  twoFactorSecret:{type:String,select:false,default:undefined},
  twoFactorTempSecret:{type:String,select:false,default:undefined}
},{timestamps:true});
export default mongoose.model("User",userSchema);