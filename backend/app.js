import express from "express";
import dotenv from "dotenv";
import { connectDB } from "./config/connectDB.js";
import { authRouter } from "./routers/authRouter.js";
import { treeRouter } from "./routers/treeRouter.js";
import { messageRouter } from "./routers/messageRouter.js";

import { validateAuthConfig } from "./services/authServices.js";
import { startEmailWorker } from "./services/emailQueue.js";
import { validateEmailQueueConfig } from "./services/emailQueue.js";
import { validateEmailConfig } from "./services/emailService.js";

dotenv.config();
validateAuthConfig();
validateEmailQueueConfig();
validateEmailConfig();
await connectDB();
startEmailWorker();

const app = express();
// The Next.js API routes are the single trusted proxy for client IP rate limits.
app.set("trust proxy", 1);
const trustedOrigins = () =>
  (process.env.TRUSTED_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin && trustedOrigins().includes(origin)) {
    res.set("Access-Control-Allow-Origin", origin);
    res.set("Access-Control-Allow-Credentials", "true");
    res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    res.set("Access-Control-Allow-Methods", "GET, POST, PUT, PATCH, DELETE, OPTIONS");
    res.vary("Origin");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({ limit: "10kb" }));
app.use((req, res, next) => {
  res.set("Cache-Control", "no-store");
  res.set("Referrer-Policy", "no-referrer");
  next();
});
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/trees", treeRouter);
app.use("/api/v1", messageRouter);
// NotFound route handler.
app.use((req, res) => {
  res.status(404).json({ status: "fail", message: "Route not found." });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error("Error:", err.message);
  const statusCode = err.statusCode || 500;
  const response = {
    status: err.status || "error",
    message:
      process.env.NODE_ENV === "production" && statusCode >= 500
        ? "Internal Server Error"
        : err.message,
  };
  if (err.code === "MESSAGES_LOCKED") {
    response.code = err.code;
    response.unlockAt = err.unlockAt;
  }
  res.status(statusCode).json(response);
});
app.listen(process.env.PORT || 4000, () => {
  console.log(`Server is running on port ${process.env.PORT || 4000}`);
});

export default app;
