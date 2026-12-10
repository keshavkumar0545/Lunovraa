import { Router } from "express";
import { initiatePayu, payuCallback } from "../controllers/paymentController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.post("/payu/initiate", protect, initiatePayu);
router.post("/payu/callback", payuCallback); // PayU posts here (no login token)
export default router;