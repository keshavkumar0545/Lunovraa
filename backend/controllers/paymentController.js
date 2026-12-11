import Checkout from "../models/Checkout.js";
import Order from "../models/Order.js";
import Product from "../models/Product.js";
import { sendOrderStatusEmail } from "../utils/orderEmails.js";
import { gatewayError, hmac, razorpay, refundPayment, safeEqual, toPaise } from "../utils/razorpay.js";

const PHONE_RE = /^[6-9]\d{9}$/;
const PINCODE_RE = /^\d{6}$/;
const ADDRESS_FIELDS = ["fullName", "phone", "street", "city", "state", "pincode"];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Checks the cart and delivery address. Prices always come from the database, never from the browser.
// Returns { items, shippingAddress, itemsPrice } or { error }
async function buildCart(requested, addr = {}) {
  if (!Array.isArray(requested) || requested.length === 0) return { error: "No products in the order" };
  for (const field of ADDRESS_FIELDS) {
    if (!String(addr[field] || "").trim()) return { error: "Please fill the complete delivery address" };
  }
  if (!PHONE_RE.test(String(addr.phone).trim())) return { error: "Invalid mobile number" };
  if (!PINCODE_RE.test(String(addr.pincode).trim())) return { error: "Invalid pincode" };

  // Merge duplicate products and check quantities
  const qtyById = new Map();
  for (const { productId, qty } of requested) {
    const n = Math.floor(Number(qty));
    if (!productId || !(n >= 1 && n <= 20)) return { error: "Invalid quantity" };
    qtyById.set(String(productId), (qtyById.get(String(productId)) || 0) + n);
  }

  const items = [];
  for (const [productId, qty] of qtyById) {
    const product = await Product.findById(productId).catch(() => null);
    if (!product || !product.isActive) return { error: "A product in your order is no longer available" };
    if (product.stock < qty) return { error: `Only ${product.stock} left of ${product.name}` };
    items.push({ product: product._id, name: product.name, image: product.images[0]?.url, price: product.price, qty });
  }

  const shippingAddress = Object.fromEntries(ADDRESS_FIELDS.map((f) => [f, String(addr[f]).trim()]));
  const itemsPrice = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  return { items, shippingAddress, itemsPrice };
}

// Turns a paid checkout into a real order. Safe to call twice at the same time
// (the browser's "verify" and Razorpay's webhook): only one of them creates the order.
// Returns { order } | { refunded: true, message } | { pending: true }
async function placeOrder(checkoutId, payment) {
  const checkout = await Checkout.findOneAndUpdate(
    { _id: checkoutId, status: { $in: ["created", "failed"] } },
    { $set: { status: "processing", paymentId: payment.id } },
    { returnDocument: "after" }
  );

  // Someone else is already placing this order: wait for them to finish
  if (!checkout) {
    for (let i = 0; i < 20; i++) {
      const c = await Checkout.findById(checkoutId);
      if (!c) return { pending: true };
      if (c.status === "placed") return { order: await Order.findById(c.order) };
      if (c.status === "refunded") return { refunded: true, message: c.error };
      await sleep(500);
    }
    return { pending: true };
  }

  try {
    // Take the items out of stock (safe even if two people buy the last piece at the same time)
    const reserved = [];
    for (const item of checkout.items) {
      const result = await Product.updateOne({ _id: item.product, stock: { $gte: item.qty } }, { $inc: { stock: -item.qty } });
      if (result.modifiedCount === 0) {
        // Out of stock after the customer paid → give the stock back and refund the money
        await Promise.all(reserved.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.qty } })));
        const message = `Sorry, ${item.name} went out of stock while you were paying. Your payment of ₹${checkout.totalPrice} has been refunded.`;
        await refundPayment(payment.id, checkout.totalPrice, { checkoutId: checkout._id.toString(), reason: "Out of stock" }).catch((err) =>
          console.error("❌ Refund failed for", payment.id, gatewayError(err))
        );
        checkout.set({ status: "refunded", error: message, keep: true });
        await checkout.save();
        return { refunded: true, message };
      }
      reserved.push(item);
    }

    const now = new Date();
    const order = await Order.create({
      user: checkout.user,
      items: checkout.items,
      shippingAddress: checkout.shippingAddress,
      itemsPrice: checkout.itemsPrice,
      deliveryCharge: 0,
      totalPrice: checkout.totalPrice,
      paymentMethod: "UPI",
      paymentStatus: "Paid",
      payment: { gatewayOrderId: payment.order_id, paymentId: payment.id, mode: payment.method, vpa: payment.vpa, paidAt: now },
      status: "Confirmed",
      statusHistory: [
        { status: "Pending", note: "Order placed", date: now },
        { status: "Confirmed", note: `Payment received via ${String(payment.method || "UPI").toUpperCase()}`, date: now },
      ],
    });

    checkout.set({ status: "placed", order: order._id, keep: true, error: undefined });
    await checkout.save();

    await order.populate("user", "name email");
    sendOrderStatusEmail(order, order.user); // "Order confirmed – payment received" (runs in background)
    return { order };
  } catch (err) {
    await Checkout.updateOne({ _id: checkoutId, status: "processing" }, { $set: { status: "created" } }); // allow a retry
    throw err;
  }
}

// POST /api/payments/razorpay/checkout   (logged-in customer)
// Body: { items: [{ productId, qty }], shippingAddress: {...} }
// Checks the cart and opens a Razorpay order. NO order is placed yet.
export const createCheckout = async (req, res) => {
  const rz = razorpay();
  if (!rz) return res.status(500).json({ message: "Online payment is not set up yet" });

  const cart = await buildCart(req.body.items, req.body.shippingAddress);
  if (cart.error) return res.status(400).json({ message: cart.error });

  const totalPrice = cart.itemsPrice; // free delivery
  if (toPaise(totalPrice) < 100) return res.status(400).json({ message: "Order amount must be at least ₹1" });

  const checkout = await Checkout.create({ user: req.user._id, ...cart, totalPrice });

  let rzOrder;
  try {
    rzOrder = await rz.orders.create({
      amount: toPaise(totalPrice),
      currency: "INR",
      receipt: checkout._id.toString(),
      notes: { checkoutId: checkout._id.toString(), customer: req.user.email },
    });
  } catch (err) {
    await checkout.deleteOne();
    const status = err?.statusCode === 401 ? 500 : 502; // a 401 here means wrong Razorpay keys, not a logged-out customer
    console.error("❌ Razorpay order failed:", gatewayError(err));
    return res.status(status).json({ message: `Could not start payment: ${gatewayError(err)}` });
  }

  checkout.razorpayOrderId = rzOrder.id;
  await checkout.save();

  res.status(201).json({
    checkoutId: checkout._id,
    key: process.env.RAZORPAY_KEY_ID, // the public key id (never the secret)
    razorpayOrderId: rzOrder.id,
    amount: rzOrder.amount,
    currency: rzOrder.currency,
    description: `${cart.items.reduce((s, i) => s + i.qty, 0)} item(s) from DecorNest`,
    prefill: { name: req.user.name, email: req.user.email, contact: cart.shippingAddress.phone },
  });
};

// POST /api/payments/razorpay/verify   (logged-in customer, called after paying in the popup)
// Body: { checkoutId, razorpay_order_id, razorpay_payment_id, razorpay_signature }
// The order is placed ONLY here (or in the webhook), after Razorpay confirms the payment.
export const verifyPayment = async (req, res) => {
  const rz = razorpay();
  if (!rz) return res.status(500).json({ message: "Online payment is not set up yet" });

  const { checkoutId, razorpay_order_id: rzOrderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = req.body;
  if (!checkoutId || !rzOrderId || !paymentId || !signature) {
    return res.status(400).json({ message: "Payment details are missing" });
  }

  const checkout = await Checkout.findOne({ _id: checkoutId, user: req.user._id }).catch(() => null);
  if (!checkout) return res.status(404).json({ message: "Checkout not found" });
  if (checkout.status === "placed") return res.json({ orderId: checkout.order });
  if (checkout.razorpayOrderId !== rzOrderId) return res.status(400).json({ message: "Payment does not match this checkout" });

  // 1. The signature proves this reply really came from Razorpay
  const expected = hmac(process.env.RAZORPAY_KEY_SECRET, `${rzOrderId}|${paymentId}`);
  if (!safeEqual(expected, String(signature))) {
    return res.status(400).json({ message: "Payment could not be verified" });
  }

  // 2. Ask Razorpay for the payment and check the order and amount
  let payment;
  try {
    payment = await rz.payments.fetch(paymentId);
  } catch (err) {
    return res.status(502).json({ message: `Could not check payment: ${gatewayError(err)}` });
  }
  if (payment.order_id !== rzOrderId || payment.amount !== toPaise(checkout.totalPrice)) {
    return res.status(400).json({ message: "Payment does not match this checkout" });
  }

  // 3. Capture it if the Razorpay account is not set to auto-capture
  if (payment.status === "authorized") {
    try {
      payment = await rz.payments.capture(paymentId, payment.amount, "INR");
    } catch {
      payment = await rz.payments.fetch(paymentId); // it may have been captured meanwhile
    }
  }
  if (payment.status !== "captured") {
    return res.status(400).json({ message: "Payment is not completed yet" });
  }

  // 4. Payment confirmed → place the order
  const result = await placeOrder(checkout._id, payment);
  if (result.order) return res.json({ orderId: result.order._id });
  if (result.refunded) return res.status(409).json({ message: result.message, refunded: true });
  return res.status(202).json({ message: "Payment received. Your order will appear in My Orders in a minute.", pending: true });
};

// POST /api/payments/razorpay/failed   { checkoutId, error }   (logged-in customer)
// Remembers why a payment attempt failed. No order exists, so nothing else changes.
export const markPaymentFailed = async (req, res) => {
  await Checkout.updateOne(
    { _id: req.body.checkoutId, user: req.user._id, status: "created" },
    { $set: { status: "failed", error: String(req.body.error || "Payment failed").slice(0, 200) } }
  ).catch(() => {});
  res.json({ ok: true });
};

// POST /api/payments/razorpay/webhook   (Razorpay's server calls this)
// Backup: places the order even if the customer closed the browser right after paying
export const razorpayWebhook = async (req, res) => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return res.status(503).json({ message: "Webhook not configured" });

  const raw = req.body; // raw bytes (see server.js)
  const signature = req.get("x-razorpay-signature") || "";
  if (!Buffer.isBuffer(raw) || !safeEqual(hmac(secret, raw), signature)) {
    return res.status(400).json({ message: "Invalid signature" });
  }

  const event = JSON.parse(raw.toString("utf8"));
  const payment = event.payload?.payment?.entity;

  if (["payment.captured", "order.paid"].includes(event.event) && payment?.status === "captured" && payment.order_id) {
    const checkout = await Checkout.findOne({ razorpayOrderId: payment.order_id });
    if (checkout && payment.amount === toPaise(checkout.totalPrice)) {
      try {
        await placeOrder(checkout._id, payment);
      } catch (err) {
        console.error("❌ Webhook could not place order:", err.message);
        return res.status(500).json({ message: "Try again" }); // Razorpay will retry
      }
    }
  }

  res.json({ ok: true });
};