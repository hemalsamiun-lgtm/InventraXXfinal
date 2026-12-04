import mongoose from "mongoose";
const schema = new mongoose.Schema({
  eventKey: { type: String, required: true, unique: true },
  event: { type: String, required: true, index: true },
  data: { type: mongoose.Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ["pending", "delivered", "failed"], default: "pending", index: true },
  attempts: { type: Number, default: 0 },
  nextAttemptAt: { type: Date, default: Date.now, index: true },
  lastError: { type: String, default: "" },
  deliveredAt: { type: Date, default: null }
}, { timestamps: true });
schema.index({ status: 1, nextAttemptAt: 1 });
export default mongoose.model("EventOutbox", schema);
