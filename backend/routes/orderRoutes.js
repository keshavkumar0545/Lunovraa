import { Router } from "express";
import {
  getMyOrders, getOrder, cancelOrder, getAllOrders, getOrderStats, updateOrderStatus, emailCustomer,
} from "../controllers/orderController.js";
import { protect, adminOnly } from "../middleware/auth.js";

// Orders are created by the payment routes, only after Razorpay confirms the payment
const router = Router();
router.use(protect);
router.get("/my", getMyOrders);
router.get("/stats", adminOnly, getOrderStats);
router.get("/", adminOnly, getAllOrders);
router.get("/:id", getOrder);
router.put("/:id/cancel", cancelOrder);
router.put("/:id/status", adminOnly, updateOrderStatus);
router.post("/:id/email", adminOnly, emailCustomer);
export default router;