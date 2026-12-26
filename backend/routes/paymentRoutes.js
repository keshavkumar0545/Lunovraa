import { Router } from "express";
import { createCheckout, verifyPayment, markPaymentFailed, razorpayWebhook } from "../controllers/paymentController.js";
import { protect } from "../middleware/auth.js";

const router = Router();
router.post("/razorpay/checkout", protect, createCheckout);
router.post("/razorpay/verify", protect, verifyPayment);
router.post("/razorpay/failed", protect, markPaymentFailed);
router.post("/razorpay/webhook", razorpayWebhook); // Razorpay's server calls this (no login token)
export default router;