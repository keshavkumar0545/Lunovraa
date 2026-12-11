import Order, { ORDER_STATUSES, PAYMENT_STATUSES } from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { sendCustomOrderEmail, sendOrderStatusEmail, sendPaymentEmail } from "../utils/orderEmails.js";
import { gatewayError, refundOrder } from "../utils/razorpay.js";

// New orders are created only after a successful Razorpay payment (see paymentController.js)

const addStatus = (order, status, note = "") => {
  order.status = status;
  order.statusHistory.push({ status, note, date: new Date() });
};

const restoreStock = (order) =>
  Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));

// GET /api/orders/my
export const getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
};

// GET /api/orders/:id   (owner or admin)
export const getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id).populate("user", "name email phone").catch(() => null);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.user?._id.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    return res.status(403).json({ message: "Not allowed" });
  }
  res.json(order);
};

// PUT /api/orders/:id/cancel   (customer)  – allowed until the order is shipped; paid orders are refunded
export const cancelOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).catch(() => null);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (!["Pending", "Confirmed"].includes(order.status)) {
    return res.status(400).json({ message: "This order is already shipped and can't be cancelled now" });
  }

  try {
    await refundOrder(order, "Cancelled by customer");
  } catch (err) {
    console.error("❌ Refund failed:", gatewayError(err));
    return res.status(502).json({ message: "Could not cancel right now. Please try again or contact support." });
  }

  addStatus(order, "Cancelled", order.paymentStatus === "Refunded" ? "Cancelled by customer · refund started" : "Cancelled by customer");
  await order.save();
  await restoreStock(order);
  sendOrderStatusEmail(order, req.user);
  res.json(order);
};

// GET /api/orders?status=Confirmed&search=   (admin)
export const getAllOrders = async (req, res) => {
  const filter = {};
  if (req.query.status && ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const orders = await Order.find(filter).populate("user", "name email phone").sort({ createdAt: -1 });
  res.json(orders);
};

// GET /api/orders/stats   (admin)   numbers for the dashboard
export const getOrderStats = async (req, res) => {
  const tz = "Asia/Kolkata";
  const DAY = 24 * 60 * 60 * 1000;
  const IST = 5.5 * 60 * 60 * 1000; // India is UTC+5:30 all year
  const today = new Date(Math.floor((Date.now() + IST) / DAY) * DAY - IST); // today's midnight in India
  const weekStart = new Date(today.getTime() - 6 * DAY);
  const monthStart = new Date(today.getTime() - 29 * DAY);
  const paid = { paymentStatus: "Paid" };

  const sum = (match) =>
    Order.aggregate([{ $match: match }, { $group: { _id: null, total: { $sum: "$totalPrice" }, count: { $sum: 1 } } }]).then(
      (r) => r[0] || { total: 0, count: 0 }
    );

  const [allPaid, todayPaid, monthPaid, byStatus, daily, totalOrders, todayOrders, customers, newCustomers, products, lowStock, outOfStock, lowStockProducts, recentOrders] =
    await Promise.all([
      sum(paid),
      sum({ ...paid, createdAt: { $gte: today } }),
      sum({ ...paid, createdAt: { $gte: monthStart } }),
      Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Order.find({ ...paid, createdAt: { $gte: weekStart } }).select("createdAt totalPrice").lean(),
      Order.countDocuments(),
      Order.countDocuments({ createdAt: { $gte: today } }),
      User.countDocuments({ role: "user" }),
      User.countDocuments({ role: "user", createdAt: { $gte: monthStart } }),
      Product.countDocuments(),
      Product.countDocuments({ stock: { $gt: 0, $lte: 5 } }),
      Product.countDocuments({ stock: { $lte: 0 } }),
      Product.find({ stock: { $lte: 5 } }).select("name stock images price").sort({ stock: 1 }).limit(6).lean(),
      Order.find().populate("user", "name email").sort({ createdAt: -1 }).limit(6),
    ]);

  // Last 7 days, including days without sales
  const dayOf = (date) => new Date(date).toLocaleDateString("en-CA", { timeZone: tz }); // "2026-12-11"
  const byDay = new Map();
  for (const o of daily) {
    const d = byDay.get(dayOf(o.createdAt)) || { revenue: 0, orders: 0 };
    byDay.set(dayOf(o.createdAt), { revenue: d.revenue + o.totalPrice, orders: d.orders + 1 });
  }
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const date = dayOf(weekStart.getTime() + i * DAY);
    const d = byDay.get(date);
    return { date, revenue: d?.revenue || 0, orders: d?.orders || 0 };
  });

  res.json({
    revenue: { total: allPaid.total, today: todayPaid.total, last30Days: monthPaid.total },
    orders: {
      total: totalOrders,
      today: todayOrders,
      paid: allPaid.count,
      byStatus: Object.fromEntries(ORDER_STATUSES.map((s) => [s, byStatus.find((b) => b._id === s)?.count || 0])),
    },
    customers: { total: customers, last30Days: newCustomers },
    products: { total: products, lowStock, outOfStock },
    last7Days,
    lowStockProducts: lowStockProducts.map((p) => ({ _id: p._id, name: p.name, stock: p.stock, price: p.price, image: p.images?.[0]?.url })),
    recentOrders,
  });
};

// PUT /api/orders/:id/status   (admin)
// Body: { status, note?, paymentStatus?, notify? }  notify=false means "don't email the customer"
// Cancelling a paid order refunds the customer automatically through Razorpay.
export const updateOrderStatus = async (req, res) => {
  const { status, note = "", paymentStatus, notify = true } = req.body;
  const order = await Order.findById(req.params.id).populate("user", "name email phone").catch(() => null);
  if (!order) return res.status(404).json({ message: "Order not found" });

  if (order.status === "Cancelled") {
    return res.status(400).json({ message: "Cancelled orders can't be changed" });
  }

  const oldPayment = order.paymentStatus;
  let statusChanged = false;

  if (status && status !== order.status) {
    if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });
    if (status === "Cancelled") {
      try {
        await refundOrder(order, note || "Cancelled by store");
      } catch (err) {
        return res.status(502).json({ message: `Refund failed, order not cancelled: ${gatewayError(err)}` });
      }
    }
    addStatus(order, status, status === "Cancelled" && order.paymentStatus === "Refunded" ? [note, "Full refund started"].filter(Boolean).join(" · ") : note);
    statusChanged = true;
    if (status === "Cancelled") await restoreStock(order);
    if (status === "Delivered" && order.paymentMethod === "COD") {
      order.paymentStatus = "Paid"; // old Cash on Delivery orders
      order.set({ "payment.paidAt": new Date(), "payment.mode": "Cash" });
    }
  }

  if (!statusChanged && paymentStatus && paymentStatus !== order.paymentStatus) {
    if (!PAYMENT_STATUSES.includes(paymentStatus)) return res.status(400).json({ message: "Invalid payment status" });
    order.paymentStatus = paymentStatus;
    if (paymentStatus === "Paid" && !order.payment?.paidAt) order.set("payment.paidAt", new Date());
  }

  await order.save();

  // Email the customer about this stage
  let emailSent = false;
  if (notify) {
    if (statusChanged) emailSent = await sendOrderStatusEmail(order, order.user, note);
    else if (order.paymentStatus !== oldPayment) emailSent = await sendPaymentEmail(order, order.user, note);
  }

  res.json({ ...order.toObject(), emailSent });
};

// POST /api/orders/:id/email   (admin)   { subject, message }
// Send any message to the customer of this order
export const emailCustomer = async (req, res) => {
  const subject = String(req.body.subject || "").trim();
  const message = String(req.body.message || "").trim();
  if (!subject || !message) return res.status(400).json({ message: "Subject and message are required" });

  const order = await Order.findById(req.params.id).populate("user", "name email").catch(() => null);
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (!order.user?.email) return res.status(400).json({ message: "This customer has no email address" });

  const sent = await sendCustomOrderEmail(order, order.user, subject, message);
  if (!sent) return res.status(502).json({ message: "Email could not be sent. Check SMTP settings in backend .env" });
  res.json({ message: `Email sent to ${order.user.email}` });
};