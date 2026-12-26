import { Router } from "express";
import {
  getMyOrders, getOrder, cancelOrder, getAllOrders, getOrderStats, updateOrderStatus, emailCustomer,
  requestOrderChange, getRequests, decideRequest,
} from "../controllers/orderController.js";
import { getDashboard, exportDashboard } from "../controllers/dashboardController.js";
import { protect, adminOnly } from "../middleware/auth.js";

// Orders are created by the payment routes, only after Razorpay confirms the payment
const router = Router();
router.use(protect);
router.get("/my", getMyOrders);
router.get("/stats", adminOnly, getOrderStats);
router.get("/dashboard", adminOnly, getDashboard);
router.get("/dashboard/export", adminOnly, exportDashboard);
router.get("/requests", adminOnly, getRequests);
router.get("/", adminOnly, getAllOrders);
router.get("/:id", getOrder);
router.put("/:id/cancel", cancelOrder);
router.post("/:id/request", requestOrderChange);
router.put("/:id/request", adminOnly, decideRequest);
router.put("/:id/status", adminOnly, updateOrderStatus);
router.post("/:id/email", adminOnly, emailCustomer);
export default router;
