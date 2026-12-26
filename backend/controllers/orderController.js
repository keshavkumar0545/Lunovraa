import Order, { ORDER_STATUSES, PAYMENT_STATUSES } from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import { sendCustomOrderEmail, sendOrderStatusEmail, sendPaymentEmail } from "../utils/orderEmails.js";
import { gatewayError, refundOrder, refundPayment } from "../utils/razorpay.js";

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

const DAY = 24 * 60 * 60 * 1000;
const RETURN_DAYS = Number(process.env.RETURN_DAYS) || 7; // same as the shop's refund policy
const OPEN_REQUEST = ["Pending", "Processing"];
const KIND_TEXT = { Cancel: "cancellation", Return: "return" };

// When the order was delivered (from its history)
const deliveredAt = (order) => [...order.statusHistory].reverse().find((h) => h.status === "Delivered")?.date || null;

// POST /api/orders/:id/request   (customer)   { kind: "Cancel" | "Return", reason, details? }
// The customer asks to cancel (before shipping) or return (after delivery). The admin approves or rejects it.
export const requestOrderChange = async (req, res) => {
  const kind = req.body?.kind;
  const reason = String(req.body?.reason || "").trim().slice(0, 100);
  const details = String(req.body?.details || "").trim().slice(0, 500);
  if (!["Cancel", "Return"].includes(kind)) return res.status(400).json({ message: "Invalid request" });
  if (!reason) return res.status(400).json({ message: "Please choose a reason" });

  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).catch(() => null);
  if (!order) return res.status(404).json({ message: "Order not found" });

  if (OPEN_REQUEST.includes(order.request?.status)) {
    return res.status(400).json({ message: `You have already asked for a ${KIND_TEXT[order.request.kind]}. We'll update you soon.` });
  }
  if (order.request?.status === "Approved") return res.status(400).json({ message: "A request for this order was already approved" });
  if (order.status === "Cancelled") return res.status(400).json({ message: "This order is already cancelled" });

  if (kind === "Cancel" && !["Pending", "Confirmed"].includes(order.status)) {
    return res.status(400).json({ message: "This order is already shipped, so it can't be cancelled. You can ask for a return after delivery." });
  }
  if (kind === "Return") {
    if (order.status !== "Delivered") return res.status(400).json({ message: "You can ask for a return once the order is delivered" });
    const delivered = deliveredAt(order);
    if (delivered && Date.now() - new Date(delivered).getTime() > RETURN_DAYS * DAY) {
      return res.status(400).json({ message: `Returns are accepted within ${RETURN_DAYS} days of delivery` });
    }
  }

  order.request = { kind, status: "Pending", reason, details, requestedAt: new Date() };
  order.statusHistory.push({ status: order.status, note: `${kind === "Cancel" ? "Cancellation" : "Return"} requested · ${reason}`, date: new Date() });
  await order.save();

  sendCustomOrderEmail(
    order,
    req.user,
    `We received your ${KIND_TEXT[kind]} request`,
    `We have received your request to ${kind === "Cancel" ? "cancel" : "return"} this order (reason: ${reason}). Our team will review it and email you soon.${
      order.paymentStatus === "Paid" ? " If it is approved, your refund is sent back to your original payment method." : ""
    }`
  );
  res.json(order);
};

// PUT /api/orders/:id/cancel   (customer)  – kept for older app versions: now creates a cancellation request
export const cancelOrder = (req, res) =>
  requestOrderChange({ params: req.params, user: req.user, body: { kind: "Cancel", reason: req.body?.reason || "Changed my mind", details: req.body?.details } }, res);

// GET /api/orders/requests?status=Pending   (admin)   cancellation & return requests
export const getRequests = async (req, res) => {
  const wanted = String(req.query.status || "Pending");
  const filter =
    wanted === "All" ? { "request.status": { $exists: true } }
    : wanted === "Pending" ? { "request.status": { $in: OPEN_REQUEST } }
    : ["Approved", "Rejected"].includes(wanted) ? { "request.status": wanted }
    : null;
  if (!filter) return res.status(400).json({ message: "Invalid status" });

  const [orders, pending, approved, rejected] = await Promise.all([
    Order.find(filter).populate("user", "name email phone").sort({ "request.requestedAt": -1 }).limit(200),
    Order.countDocuments({ "request.status": { $in: OPEN_REQUEST } }),
    Order.countDocuments({ "request.status": "Approved" }),
    Order.countDocuments({ "request.status": "Rejected" }),
  ]);
  res.json({ orders, counts: { Pending: pending, Approved: approved, Rejected: rejected, All: pending + approved + rejected } });
};

// PUT /api/orders/:id/request   (admin)   { action: "approve" | "reject", note?, amount?, restock? }
// Approving refunds the customer through Razorpay (full amount unless a smaller amount is given).
export const decideRequest = async (req, res) => {
  const action = req.body?.action;
  const note = String(req.body?.note || "").trim().slice(0, 300);
  if (!["approve", "reject"].includes(action)) return res.status(400).json({ message: "Invalid action" });
  if (action === "reject" && !note) return res.status(400).json({ message: "Please write a reason for the customer" });

  // Lock the request so it can't be approved twice (two admins, double click) → no double refunds
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, "request.status": "Pending" },
    { $set: { "request.status": "Processing" } },
    { returnDocument: "after" }
  )
    .populate("user", "name email phone")
    .catch(() => null);
  if (!order) {
    const exists = await Order.exists({ _id: req.params.id }).catch(() => null);
    return res.status(exists ? 409 : 404).json({ message: exists ? "This request was already handled. Refresh the page." : "Order not found" });
  }
  const unlock = () => Order.updateOne({ _id: order._id, "request.status": "Processing" }, { $set: { "request.status": "Pending" } });
  const kind = order.request.kind;

  try {
    if (action === "reject") {
      order.request.status = "Rejected";
      order.statusHistory.push({ status: order.status, note: `${kind === "Cancel" ? "Cancellation" : "Return"} request declined · ${note}`, date: new Date() });
    } else {
      if (kind === "Cancel" && !["Pending", "Confirmed"].includes(order.status)) {
        await unlock();
        return res.status(400).json({ message: "This order is already shipped, so it can't be cancelled. Reject the request or wait for a return request." });
      }

      // Refund amount: full order total unless the admin gives a smaller amount
      const amount = req.body.amount === undefined || req.body.amount === null || req.body.amount === "" ? order.totalPrice : Math.round(Number(req.body.amount) * 100) / 100;
      if (!(amount > 0 && amount <= order.totalPrice)) {
        await unlock();
        return res.status(400).json({ message: `Refund amount must be between ₹1 and ₹${order.totalPrice}` });
      }

      let refundNote = "";
      if (order.paymentStatus === "Paid" && order.payment?.paymentId) {
        const refund = await refundPayment(order.payment.paymentId, amount, {
          orderId: order._id.toString(),
          reason: `${kind} approved${note ? `: ${note}` : ""}`.slice(0, 200),
        });
        order.paymentStatus = "Refunded";
        order.set("payment.refundId", refund.id);
        order.set("payment.refundedAt", new Date());
        order.request.refundAmount = amount;
        refundNote = `Refund of ₹${amount.toLocaleString("en-IN")} started`;
      } else if (order.paymentStatus === "Paid") {
        // Old Cash on Delivery order: there is no online payment to refund
        order.paymentStatus = "Refunded";
        order.set("payment.refundedAt", new Date());
        order.request.refundAmount = amount;
        refundNote = `Refund of ₹${amount.toLocaleString("en-IN")} to be paid manually (Cash on Delivery order)`;
      }

      const historyNote = [kind === "Cancel" ? "Cancellation approved" : "Return approved", refundNote, note].filter(Boolean).join(" · ");
      if (kind === "Cancel") {
        addStatus(order, "Cancelled", historyNote);
        await restoreStock(order);
      } else {
        order.statusHistory.push({ status: "Returned", note: historyNote, date: new Date() });
        if (req.body.restock !== false) await restoreStock(order);
      }
      order.request.status = "Approved";
    }

    order.request.decidedAt = new Date();
    order.request.adminNote = note;
    await order.save();
  } catch (err) {
    await unlock();
    console.error("❌ Request approval failed:", gatewayError(err));
    return res.status(502).json({ message: `Refund failed, nothing was changed: ${gatewayError(err)}` });
  }

  // Tell the customer
  const what = KIND_TEXT[kind];
  const message =
    order.request.status === "Rejected"
      ? `We're sorry, we could not approve your ${what} request. Reason: ${note}. If you have questions, just reply to this email.`
      : `Your ${what} request is approved.${
          order.request.refundAmount
            ? ` A refund of ₹${order.request.refundAmount.toLocaleString("en-IN")} has been started to your original payment method. It usually reaches your account in 5–7 business days.`
            : ""
        }${note ? ` Note from our team: ${note}` : ""}`;
  const emailSent = await sendCustomOrderEmail(order, order.user, `Your ${what} request is ${order.request.status === "Rejected" ? "declined" : "approved"}`, message);

  res.json({ ...order.toObject(), emailSent });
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

  const [allPaid, todayPaid, monthPaid, byStatus, daily, totalOrders, todayOrders, customers, newCustomers, products, lowStock, outOfStock, lowStockProducts, recentOrders, openRequests] =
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
      Order.countDocuments({ "request.status": { $in: OPEN_REQUEST } }),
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
    openRequests, // cancel / return requests waiting for the admin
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
    if (status === "Cancelled" && OPEN_REQUEST.includes(order.request?.status)) {
      // The store cancelled it directly: close the customer's open request too
      order.request.status = "Approved";
      order.request.decidedAt = new Date();
      order.request.adminNote = note || "Cancelled by store";
      if (order.paymentStatus === "Refunded") order.request.refundAmount = order.totalPrice;
    }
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
