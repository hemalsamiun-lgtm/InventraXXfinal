import jwt from "jsonwebtoken";
import User from "../models/User.js";
export async function protect(req,res,next){
  try{
    const header=req.headers.authorization||"";
    if(!header.startsWith("Bearer ")) return res.status(401).json({message:"Authentication required"});
    const token=header.slice(7);
    const decoded=jwt.verify(token,process.env.JWT_SECRET,{issuer:"inventrexx",audience:"inventrexx-client"});
    const user=await User.findById(decoded.id).select("-password");
    if(!user||!user.active) return res.status(401).json({message:"Account unavailable"});
    req.user=user; next();
  }catch(err){return res.status(401).json({message:"Invalid or expired token"});}
}
export const allowRoles=(...roles)=>(req,res,next)=>{
  if(!req.user||!roles.includes(req.user.role)) return res.status(403).json({message:"You do not have permission"});
  next();
};