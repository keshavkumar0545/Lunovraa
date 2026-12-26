import { Router } from "express";
import { register, login, getMe, updateMe } from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

import { rateLimit } from "../middleware/rateLimit.js";

const router = Router();
// 10 login tries per 15 minutes, 5 new accounts per hour, from one IP
const loginLimit = rateLimit({ windowMs: 15 * 60 * 1000, max: 10, message: "Too many login attempts. Please try again in 15 minutes." });
const registerLimit = rateLimit({ windowMs: 60 * 60 * 1000, max: 5, message: "Too many sign-ups from this network. Please try again later." });
router.post("/register", registerLimit, register);
router.post("/login", loginLimit, login);
router.get("/me", protect, getMe);
router.put("/me", protect, updateMe);
export default router;