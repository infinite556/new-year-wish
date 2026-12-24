import crypto from "node:crypto";
import { EmailJob } from "../models/emailJobModel.js";
import { sendEmailVerificationEmail, sendPasswordResetEmail } from "./emailService.js";

const key = () => {
  const value = process.env.EMAIL_JOB_ENCRYPTION_KEY;
  if (!value) throw new Error("EMAIL_JOB_ENCRYPTION_KEY must be configured");
  const result = Buffer.from(value, "base64");
  if (result.length !== 32)
    throw new Error(
      "EMAIL_JOB_ENCRYPTION_KEY must be a base64-encoded 32-byte key",
    );
  return result;
};
export const validateEmailQueueConfig = () => key();
const encrypt = (payload) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), encrypted]).toString("base64");
};
const decrypt = (value) => {
  const raw = Buffer.from(value, "base64");
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key(),
    raw.subarray(0, 12),
  );
  decipher.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(
    Buffer.concat([
      decipher.update(raw.subarray(28)),
      decipher.final(),
    ]).toString("utf8"),
  );
};
export const enqueueEmail = (type, payload) =>
  EmailJob.create({ type, payload: encrypt(payload) });

export const processEmailJobs = async () => {
  const now = new Date();
  const job = await EmailJob.findOneAndUpdate(
    { status: "pending", runAt: { $lte: now } },
    { $set: { status: "processing", lockedAt: now }, $inc: { attempts: 1 } },
    { new: true },
  ).select("+payload");
  if (!job) return false;
  try {
    const payload = decrypt(job.payload);
    if (job.type === "password-reset") await sendPasswordResetEmail(payload);
    else if (job.type === "email-verification") await sendEmailVerificationEmail(payload);
    else throw new Error("Unsupported email job type");
    await EmailJob.updateOne(
      { _id: job._id, status: "processing" },
      { $set: { status: "sent" }, $unset: { payload: 1 } },
    );
  } catch (error) {
    const retry = job.attempts < 5;
    // Do not include decrypted payloads, recipient addresses, URLs, or credentials.
    console.error("Email job delivery failed", {
      jobId: String(job._id),
      type: job.type,
      attempt: job.attempts,
      code: error?.code || "unknown",
      message: error?.message || "Unknown delivery error",
      retrying: retry,
    });
    await EmailJob.updateOne(
      { _id: job._id, status: "processing" },
      {
        $set: {
          status: retry ? "pending" : "failed",
          runAt: new Date(
            Date.now() + Math.min(3600000, 60000 * 2 ** job.attempts),
          ),
          lastError: "delivery failed",
        },
      },
    );
  }
  return true;
};

export const startEmailWorker = () =>
  setInterval(() => {
    processEmailJobs().catch(() => undefined);
  }, 5000).unref();
