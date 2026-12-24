import express from "express";
import {
  checkSlugAvailability,
  createTree,
  getPublicTree,
  getTreeCatalog,
  getMyTree,
  getTreeWishes,
  updateMyTree,
} from "../controllers/tree.controller.js";
import { createMessage } from "../controllers/message.controller.js";
import { validateOrigin } from "../middleware/csrf.js";
import { limitWishSends } from "../middleware/limitWishSends.js";
import { protect } from "../middleware/protect.js";
import { validateBody } from "../middleware/validateBody.js";
import { createTreeSchema, wishSchema } from "../middleware/requestSchemas.js";

export const treeRouter = express.Router();

treeRouter.get("/catalog", getTreeCatalog);
treeRouter.get("/check-slug/:slug", checkSlugAvailability);
treeRouter.post(
  "/",
  validateOrigin,
  protect,
  validateBody(createTreeSchema),
  createTree,
);
treeRouter.get("/me", protect, getMyTree);
treeRouter.patch("/me", validateOrigin, protect, updateMyTree);
treeRouter.get("/:slug/wishes", protect, getTreeWishes);
treeRouter.post(
  "/:slug/wishes",
  validateOrigin,
  limitWishSends,
  validateBody(wishSchema),
  createMessage,
);
treeRouter.get("/:slug", getPublicTree);
