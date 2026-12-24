import { AuthRateLimit } from "../models/authRateLimitModel.js";
import { hashToken } from "../services/authServices.js";
import AppError from "../utils/appError.js";

const WINDOW_MS = 60 * 1000;
const MAX_WISHES_PER_WINDOW = 5;

export async function limitWishSends(req, _res, next) {
  try {
    const now = new Date();
    const sender = req.user?._id ? `user:${req.user._id}` : "guest";
    const key = hashToken(`wish:${sender}:${req.ip || "unknown"}`);
    const expiresAt = new Date(now.getTime() + WINDOW_MS);
    let record = await AuthRateLimit.findOneAndUpdate(
      { key, expiresAt: { $gt: now } },
      { $inc: { count: 1 }, $set: { expiresAt } },
      { new: true },
    );

    if (!record) {
      record = await AuthRateLimit.findOneAndUpdate(
        { key, expiresAt: { $lte: now } },
        { $set: { count: 1, expiresAt } },
        { new: true },
      );
    }

    if (!record) {
      try {
        record = await AuthRateLimit.create({ key, count: 1, expiresAt });
      } catch (error) {
        if (error?.code !== 11000) throw error;
        record = await AuthRateLimit.findOneAndUpdate(
          { key, expiresAt: { $gt: now } },
          { $inc: { count: 1 }, $set: { expiresAt } },
          { new: true },
        );
      }
    }

    if (!record) {
      throw new AppError("Could not verify the wish rate limit.", 503);
    }
    if (record.count > MAX_WISHES_PER_WINDOW) {
      throw new AppError("Please wait before sending another wish.", 429);
    }
    next();
  } catch (error) {
    next(error);
  }
}
