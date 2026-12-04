import AuditLog from "../models/AuditLog.js";
export async function writeAudit({user,action,entity,entityId,details={},req}){
  try { await AuditLog.create({user:user?._id,action,entity,entityId:String(entityId||""),details,ip:req?.ip}); }
  catch(err){ console.error("Audit log error:",err.message); }
}