import express from "express";
import {
  login,
  logout,
  logoutAll,
  me,
  refresh,
  register,
  forgotPassword,
  resetPassword,
  resendVerification,
  verifyEmail,
  startGoogleLogin,
  completeGoogleLogin,
} from "../controllers/authController.js";
import { protect } from "../middleware/protect.js";
import { validateOrigin } from "../middleware/csrf.js";

export const authRouter = express.Router();

authRouter.use(validateOrigin);
authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.post("/logout-all", protect, logoutAll);
authRouter.get("/me", protect, me);
authRouter.post("/forgot-password", forgotPassword);
authRouter.post("/reset-password", resetPassword);
authRouter.post("/verify-email", verifyEmail);
authRouter.post("/resend-verification", resendVerification);
authRouter.get("/google", startGoogleLogin);
authRouter.get("/google/callback", completeGoogleLogin);
