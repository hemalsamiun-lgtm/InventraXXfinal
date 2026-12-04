import mongoose from "mongoose";
const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  type: { type: String, enum: ["low_stock", "expiry", "task_assigned", "task_reminder", "stock_movement", "system"], default: "system", index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 1200 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  dedupeKey: { type: String, unique: true, sparse: true },
  readAt: { type: Date, default: null, index: true }
}, { timestamps: true });
schema.index({ user: 1, createdAt: -1 });
export default mongoose.model("Notification", schema);
