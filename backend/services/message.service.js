import { Tree as treeModel } from "../models/treeModel.js";
import { Message as messageModel } from "../models/messageModel.js";
import { getMessageUnlockStatus } from "./unlock.service.js";
import AppError from "../utils/appError.js";

const runMessageOperation = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    if (error?.name === "ValidationError" || error?.name === "CastError") {
      throw new AppError("Invalid message data.", 400);
    }
    throw error;
  }
};

const sanitizeText = (value) =>
  value
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();

const getMessageFields = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new AppError("Message data must be an object.", 400);
  }

  if (typeof data.content !== "string" || !data.content.trim()) {
    throw new AppError("Message content is required.", 400);
  }
  const content = sanitizeText(data.content);
  if (!content) {
    throw new AppError("Message content is required.", 400);
  }
  if (content.length > 500) {
    throw new AppError("Message content cannot exceed 500 characters.", 400);
  }

  if (data.senderType === "anonymous") {
    return { content, senderType: "anonymous", senderName: null };
  }

  if (data.senderType === "named") {
    if (typeof data.senderName !== "string" || !data.senderName.trim()) {
      throw new AppError("A sender name is required for named messages.", 400);
    }
    const senderName = sanitizeText(data.senderName);
    if (!senderName) {
      throw new AppError("A sender name is required for named messages.", 400);
    }
    if (senderName.length > 50) {
      throw new AppError("Sender name cannot exceed 50 characters.", 400);
    }
    return { content, senderType: "named", senderName };
  }

  throw new AppError("Sender type must be anonymous or named.", 400);
};

const findUserTree = async (userId) => {
  const tree = await treeModel.findOne({ user: userId }).select("_id");
  if (!tree) throw new AppError("You do not have a tree yet.", 404);
  return tree;
};

export const createMessage = (slug, data) =>
  runMessageOperation(async () => {
    const normalizedSlug =
      typeof slug === "string" ? slug.trim().toLowerCase() : "";
    const tree = await treeModel.findOne({ slug: normalizedSlug }).select("_id");
    if (!tree) throw new AppError("Tree not found.", 404);

    const fields = getMessageFields(data);
    await messageModel.create({ ...fields, tree: tree._id });
    return { submitted: true };
  });

export const getMyMessages = (userId) =>
  runMessageOperation(async () => {
    const tree = await findUserTree(userId);
    const unlockStatus = getMessageUnlockStatus();
    if (!unlockStatus.isUnlocked) {
      const error = new AppError("Messages are locked until the reveal date.", 403);
      error.code = "MESSAGES_LOCKED";
      error.unlockAt = unlockStatus.unlockAt;
      throw error;
    }

    return messageModel
      .find({ tree: tree._id })
      .select("-tree -__v")
      .sort({ createdAt: -1 });
  });

export const getMyMessagesCount = (userId) =>
  runMessageOperation(async () => {
    const tree = await findUserTree(userId);
    const { isUnlocked, unlockAt } = getMessageUnlockStatus();
    const count = await messageModel.countDocuments({ tree: tree._id });
    return { count, isUnlocked, unlockAt };
  });
