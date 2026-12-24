import express from "express";
import {
  createMessage,
  getMyMessages,
  getMyMessagesCount,
} from "../controllers/message.controller.js";
import { getPublicTree } from "../controllers/tree.controller.js";
import { validateOrigin } from "../middleware/csrf.js";
import { limitWishSends } from "../middleware/limitWishSends.js";
import { protect } from "../middleware/protect.js";
import { validateBody } from "../middleware/validateBody.js";
import { wishSchema } from "../middleware/requestSchemas.js";

export const messageRouter = express.Router();

messageRouter.get("/public/trees/:slug", getPublicTree);
messageRouter.post(
  "/public/trees/:slug/messages",
  validateOrigin,
  limitWishSends,
  validateBody(wishSchema),
  createMessage,
);
messageRouter.get("/messages/me/count", protect, getMyMessagesCount);
messageRouter.get("/messages/me", protect, getMyMessages);
