import { Router } from "express";
import {
  login,
  getCurrentUser,
  logout,
} from "../controllers/auth.controller.js";
import { rateLimit } from "express-rate-limit";
import { authenticate } from "../middleware/auth.js";
const router = Router();

router.post(
  "/login",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 40,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many login attempts. Try again in 15 minutes." },
  }),
  login,
);
router.get("/me", authenticate, getCurrentUser);
router.post("/logout", authenticate, logout);
export default router;
