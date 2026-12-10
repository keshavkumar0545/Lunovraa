import Order, { ORDER_STATUSES, PAYMENT_STATUSES } from "../models/Order.js";
import Product from "../models/Product.js";
import { sendCustomOrderEmail, sendOrderStatusEmail, sendPaymentEmail } from "../utils/orderEmails.js";

export const DELIVERY_CHARGE = 40; // flat ₹40 on every order

const PHONE_RE = /^[6-9]\d{9}$/;
const PINCODE_RE = /^\d{6}$/;

const addStatus = (order, status, note = "") => {
  order.status = status;
  order.statusHistory.push({ status, note, date: new Date() });
};

const restoreStock = (order) =>
  Promise.all(order.items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));

// POST /api/orders
// Body: { items: [{ productId, qty }], shippingAddress: {...}, paymentMethod: "COD" | "UPI" }
export const createOrder = async (req, res) => {
  const { items: requested, shippingAddress: addr = {}, paymentMethod } = req.body;

  if (!Array.isArray(requested) || requested.length === 0) {
    return res.status(400).json({ message: "No products in the order" });
  }
  if (!["COD", "UPI"].includes(paymentMethod)) {
    return res.status(400).json({ message: "Choose Cash on Delivery or UPI" });
  }
  for (const field of ["fullName", "phone", "street", "city", "state", "pincode"]) {
    if (!String(addr[field] || "").trim()) {
      return res.status(400).json({ message: "Please fill the complete delivery address" });
    }
  }
  if (!PHONE_RE.test(addr.phone)) return res.status(400).json({ message: "Invalid mobile number" });
  if (!PINCODE_RE.test(addr.pincode)) return res.status(400).json({ message: "Invalid pincode" });

  // Merge duplicate products and check quantities
  const qtyById = new Map();
  for (const { productId, qty } of requested) {
    const n = Math.floor(Number(qty));
    if (!productId || !(n >= 1 && n <= 20)) return res.status(400).json({ message: "Invalid quantity" });
    qtyById.set(productId, (qtyById.get(productId) || 0) + n);
  }

  // Always take product names and prices from the database, never from the browser
  const items = [];
  for (const [productId, qty] of qtyById) {
    const product = await Product.findById(productId);
    if (!product || !product.isActive) return res.status(404).json({ message: "A product in your order is no longer available" });
    if (product.stock < qty) return res.status(400).json({ message: `Only ${product.stock} left of ${product.name}` });
    items.push({ product: product._id, name: product.name, image: product.images[0]?.url, price: product.price, qty });
  }

  // Reserve stock (safe even if two people order the last piece at the same time)
  const reserved = [];
  for (const item of items) {
    const result = await Product.updateOne(
      { _id: item.product, stock: { $gte: item.qty } },
      { $inc: { stock: -item.qty } }
    );
    if (result.modifiedCount === 0) {
      await Promise.all(reserved.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));
      return res.status(400).json({ message: `${item.name} just went out of stock` });
    }
    reserved.push(item);
  }

  const itemsPrice = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  const order = new Order({
    user: req.user._id,
    items,
    shippingAddress: {
      fullName: addr.fullName.trim(),
      phone: addr.phone.trim(),
      street: addr.street.trim(),
      city: addr.city.trim(),
      state: addr.state.trim(),
      pincode: addr.pincode.trim(),
    },
    itemsPrice,
    deliveryCharge: DELIVERY_CHARGE,
    totalPrice: itemsPrice + DELIVERY_CHARGE,
    paymentMethod,
  });
  addStatus(order, "Pending", paymentMethod === "COD" ? "Order placed (Cash on Delivery)" : "Waiting for UPI payment");
  await order.save();

  sendOrderStatusEmail(order, req.user); // "We received your order" (runs in background)
  res.status(201).json(order);
};

// GET /api/orders/my
export const getMyOrders = async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
};

// GET /api/orders/:id   (owner or admin)
export const getOrder = async (req, res) => {
  const order = await Order.findById(req.params.id).populate("user", "name email phone");
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.user?._id.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    return res.status(403).json({ message: "Not allowed" });
  }
  res.json(order);
};

// PUT /api/orders/:id/cancel   (user)
export const cancelOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id });
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (!["Pending", "Confirmed"].includes(order.status)) {
    return res.status(400).json({ message: "This order can't be cancelled now" });
  }
  if (order.paymentStatus === "Paid") {
    return res.status(400).json({ message: "This order is already paid. Please contact support to cancel." });
  }
  addStatus(order, "Cancelled", "Cancelled by customer");
  await order.save();
  await restoreStock(order);
  sendOrderStatusEmail(order, req.user, "Cancelled by you");
  res.json(order);
};

// GET /api/orders?status=Pending   (admin)
export const getAllOrders = async (req, res) => {
  const filter = {};
  if (req.query.status && ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const orders = await Order.find(filter).populate("user", "name email phone").sort({ createdAt: -1 });
  res.json(orders);
};

// PUT /api/orders/:id/status   (admin)
// Body: { status, note?, paymentStatus?, notify? }  notify=false means "don't email the customer"
export const updateOrderStatus = async (req, res) => {
  const { status, note = "", paymentStatus, notify = true } = req.body;
  const order = await Order.findById(req.params.id).populate("user", "name email phone");
  if (!order) return res.status(404).json({ message: "Order not found" });

  if (order.status === "Cancelled") {
    return res.status(400).json({ message: "Cancelled orders can't be changed" });
  }

  const oldPayment = order.paymentStatus;
  let statusChanged = false;

  if (status && status !== order.status) {
    if (!ORDER_STATUSES.includes(status)) return res.status(400).json({ message: "Invalid status" });
    addStatus(order, status, note);
    statusChanged = true;
    if (status === "Cancelled") await restoreStock(order);
    if (status === "Delivered" && order.paymentMethod === "COD") {
      order.paymentStatus = "Paid";
      order.set({ "payment.paidAt": new Date(), "payment.mode": "Cash" });
    }
  }

  if (paymentStatus && paymentStatus !== order.paymentStatus) {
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

  const order = await Order.findById(req.params.id).populate("user", "name email");
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (!order.user?.email) return res.status(400).json({ message: "This customer has no email address" });

  const sent = await sendCustomOrderEmail(order, order.user, subject, message);
  if (!sent) return res.status(502).json({ message: "Email could not be sent. Check SMTP settings in backend .env" });
  res.json({ message: `Email sent to ${order.user.email}` });
};