import crypto from "node:crypto";
import { Tree as treeModel } from "../models/treeModel.js";
import { Message as messageModel } from "../models/messageModel.js";
import { getAvailableTreeById } from "../lib/trees.js";
import { getMessageUnlockStatus } from "./unlock.service.js";
import AppError from "../utils/appError.js";

const editableFields = ["slug", "displayName", "greetingMessage"];
const editableThemeFields = [
  "treeStyle",
  "treeColor",
  "background",
  "ornaments",
  "lights",
];

const assertObject = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    throw new AppError("Tree data must be an object.", 400);
  }
};

const getTreeFields = (data) => {
  assertObject(data);
  const fields = {};

  for (const field of editableFields) {
    if (field === "displayName" && !data.displayName && data.title) {
      fields.displayName = data.title;
    } else if (Object.prototype.hasOwnProperty.call(data, field)) {
      fields[field] = data[field];
    }
  }

  if (Object.prototype.hasOwnProperty.call(data, "theme")) {
    if (!data.theme || typeof data.theme !== "object" || Array.isArray(data.theme)) {
      throw new AppError("Theme data must be an object.", 400);
    }

    fields.theme = {};
    for (const field of editableThemeFields) {
      if (Object.prototype.hasOwnProperty.call(data.theme, field)) {
        fields.theme[field] = data.theme[field];
      }
    }
    if (!Object.keys(fields.theme).length) delete fields.theme;
  }

  return fields;
};

const normalizeSlug = (slug) => {
  if (typeof slug !== "string" || !slug.trim()) {
    throw new AppError("A valid slug is required.", 400);
  }
  return slug.trim().toLowerCase();
};

const runTreeOperation = async (operation) => {
  try {
    return await operation();
  } catch (error) {
    if (error?.code === 11000) {
      throw new AppError("A tree or slug with these details already exists.", 409);
    }
    if (error?.name === "ValidationError" || error?.name === "CastError") {
      throw new AppError("Invalid tree data.", 400);
    }
    throw error;
  }
};

export const createTree = (userId, data) =>
  runTreeOperation(async () => {
    const fields = getTreeFields(data);

    if (typeof fields.displayName !== "string" || !fields.displayName.trim()) {
      throw new AppError("A display name is required.", 400);
    }
    fields.displayName = fields.displayName.trim();
    const treeId =
      typeof data.treeId === "string" && data.treeId.trim()
        ? data.treeId.trim()
        : data.theme?.treeStyle || "classic";
    if (!getAvailableTreeById(treeId)) {
      throw new AppError("Select an available tree style.", 400);
    }
    fields.treeId = treeId;
    fields.theme = { ...fields.theme, treeStyle: treeId };

    if (await treeModel.exists({ user: userId })) {
      throw new AppError("You already have a tree.", 409);
    }

    if (fields.slug) {
      fields.slug = normalizeSlug(fields.slug);
    } else {
      const baseSlug =
        fields.displayName
          .normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "")
          .slice(0, 48) || "my-tree";
      fields.slug = baseSlug;
      if (await treeModel.exists({ slug: fields.slug })) {
        fields.slug = `${baseSlug}-${crypto.randomBytes(3).toString("hex")}`;
      }
    }
    if (await treeModel.exists({ slug: fields.slug })) {
      throw new AppError("This slug is already taken.", 409);
    }

    return treeModel.create({ ...fields, user: userId });
  });

export const getMyTree = (userId) =>
  runTreeOperation(async () => {
    const tree = await treeModel.findOne({ user: userId });
    if (!tree) throw new AppError("You do not have a tree yet.", 404);
    return tree;
  });

export const updateMyTree = (userId, data) =>
  runTreeOperation(async () => {
    const fields = getTreeFields(data);
    if (!Object.keys(fields).length) {
      throw new AppError("Provide at least one tree field to update.", 400);
    }

    const tree = await treeModel.findOne({ user: userId });
    if (!tree) throw new AppError("You do not have a tree yet.", 404);

    const updates = {};
    for (const field of editableFields) {
      if (Object.prototype.hasOwnProperty.call(fields, field)) {
        updates[field] =
          field === "slug" ? normalizeSlug(fields[field]) : fields[field];
      }
    }
    if (fields.theme) {
      for (const [field, value] of Object.entries(fields.theme)) {
        updates[`theme.${field}`] = value;
      }
    }

    if (
      updates.slug &&
      updates.slug !== tree.slug &&
      (await treeModel.exists({ slug: updates.slug, _id: { $ne: tree._id } }))
    ) {
      throw new AppError("This slug is already taken.", 409);
    }

    const updatedTree = await treeModel.findOneAndUpdate(
      { _id: tree._id, user: userId },
      { $set: updates },
      { new: true, runValidators: true },
    );
    if (!updatedTree) throw new AppError("You do not have a tree yet.", 404);
    return updatedTree;
  });

export const checkSlugAvailability = (slug) =>
  runTreeOperation(async () => {
    const normalizedSlug = normalizeSlug(slug);
    const exists = await treeModel.exists({ slug: normalizedSlug });
    return { slug: normalizedSlug, available: !exists };
  });

export const getPublicTree = (slug) =>
  runTreeOperation(async () => {
    const normalizedSlug = normalizeSlug(slug);
    const tree = await treeModel
      .findOne({ slug: normalizedSlug })
      .select("slug displayName greetingMessage theme treeId");
    if (!tree) throw new AppError("Tree not found.", 404);

    const messageCount = await messageModel.countDocuments({ tree: tree._id });
    const { isUnlocked, unlockAt } = getMessageUnlockStatus();
    return { tree, messageCount, isUnlocked, unlockAt };
  });

export const getTreeWishes = (slug, userId) =>
  runTreeOperation(async () => {
    const normalizedSlug = normalizeSlug(slug);
    const tree = await treeModel
      .findOne({ slug: normalizedSlug })
      .select("_id user");
    if (!tree) throw new AppError("Tree not found.", 404);
    if (String(tree.user) !== String(userId)) {
      throw new AppError("You are not allowed to view these wishes.", 403);
    }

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
