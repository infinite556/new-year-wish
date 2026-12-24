import {
  checkSlugAvailability as checkSlugAvailabilityService,
  createTree as createTreeService,
  getMyTree as getMyTreeService,
  getPublicTree as getPublicTreeService,
  getTreeWishes as getTreeWishesService,
  updateMyTree as updateMyTreeService,
} from "../services/tree.service.js";
import { getTreeById, TREES } from "../lib/trees.js";
import AppError from "../utils/appError.js";
import { catchAsync } from "../utils/catchAsync.js";

const publicTree = (tree) => {
  const value = tree.toObject();
  delete value.user;
  delete value.__v;
  const treeId = value.treeId || value.theme?.treeStyle || "classic";
  return {
    ...value,
    treeId,
    treeConfig: getTreeById(treeId) || getTreeById("classic"),
  };
};

export const getTreeCatalog = catchAsync(async (_req, res) => {
  res.status(200).json({
    status: "success",
    data: { trees: TREES },
  });
});

export const createTree = catchAsync(async (req, res, next) => {
  if (!req.user.emailVerified) {
    return next(new AppError("Verify your email before creating a tree.", 403));
  }

  const tree = await createTreeService(req.user._id, req.body);
  res.status(201).json({
    status: "success",
    data: { tree: publicTree(tree) },
  });
});

export const getMyTree = catchAsync(async (req, res) => {
  const tree = await getMyTreeService(req.user._id);
  res.status(200).json({
    status: "success",
    data: { tree: publicTree(tree) },
  });
});

export const updateMyTree = catchAsync(async (req, res) => {
  const tree = await updateMyTreeService(req.user._id, req.body);
  res.status(200).json({
    status: "success",
    data: { tree: publicTree(tree) },
  });
});

export const checkSlugAvailability = catchAsync(async (req, res) => {
  const result = await checkSlugAvailabilityService(req.params.slug);
  res.status(200).json({
    status: "success",
    data: result,
  });
});

export const getPublicTree = catchAsync(async (req, res) => {
  const result = await getPublicTreeService(req.params.slug);
  res.status(200).json({
    status: "success",
    data: {
      tree: publicTree(result.tree),
      messageCount: result.messageCount,
      isUnlocked: result.isUnlocked,
      unlockAt: result.unlockAt,
    },
  });
});

export const getTreeWishes = catchAsync(async (req, res) => {
  const wishes = await getTreeWishesService(req.params.slug, req.user._id);
  res.status(200).json({
    status: "success",
    data: { wishes },
  });
});
