import mongoose from "mongoose";

const emailJobSchema = new mongoose.Schema({
  type: { type: String, enum: ["password-reset", "email-verification"], required: true },
  payload: { type: String, required: true, select: false },
  status: { type: String, enum: ["pending", "processing", "sent", "failed"], default: "pending", index: true },
  attempts: { type: Number, default: 0 },
  runAt: { type: Date, default: Date.now, index: true },
  lockedAt: Date,
  lastError: String,
}, { timestamps: true });
emailJobSchema.index({ status: 1, runAt: 1 });
export const EmailJob = mongoose.model("EmailJob", emailJobSchema);
