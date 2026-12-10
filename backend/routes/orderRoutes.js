import { Router } from "express";
import {
  createOrder, getMyOrders, getOrder, cancelOrder, getAllOrders, updateOrderStatus, emailCustomer,
} from "../controllers/orderController.js";
import { protect, adminOnly } from "../middleware/auth.js";

const router = Router();
router.use(protect);
router.post("/", createOrder);
router.get("/my", getMyOrders);
router.get("/", adminOnly, getAllOrders);
router.get("/:id", getOrder);
router.put("/:id/cancel", cancelOrder);
router.put("/:id/status", adminOnly, updateOrderStatus);
router.post("/:id/email", adminOnly, emailCustomer);
export default router;