import crypto from "crypto";
import Order from "../models/Order.js";
import User from "../models/User.js";
import { sendPaymentEmail } from "../utils/orderEmails.js";

const PAYU_URLS = {
  test: "https://test.payu.in/_payment",
  live: "https://secure.payu.in/_payment",
};

const sha512 = (text) => crypto.createHash("sha512").update(text).digest("hex");

const payuConfig = () => ({
  key: process.env.PAYU_KEY,
  salt: process.env.PAYU_SALT,
  url: PAYU_URLS[process.env.PAYU_MODE === "live" ? "live" : "test"],
});

// Hash we send to PayU:
// sha512(key|txnid|amount|productinfo|firstname|email|udf1|udf2|udf3|udf4|udf5||||||SALT)
const requestHash = (p, salt) =>
  sha512([p.key, p.txnid, p.amount, p.productinfo, p.firstname, p.email,
          p.udf1 || "", p.udf2 || "", p.udf3 || "", p.udf4 || "", p.udf5 || "",
          "", "", "", "", "", salt].join("|"));

// Hash PayU sends back (reverse order):
// sha512([additionalCharges|]SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key)
const responseHash = (p, salt) => {
  const parts = [salt, p.status, "", "", "", "", "",
                 p.udf5 || "", p.udf4 || "", p.udf3 || "", p.udf2 || "", p.udf1 || "",
                 p.email, p.firstname, p.productinfo, p.amount, p.txnid, p.key];
  if (p.additionalCharges) parts.unshift(p.additionalCharges);
  return sha512(parts.join("|"));
};

const safeEqual = (a = "", b = "") =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// POST /api/payments/payu/initiate   { orderId }   (logged-in user)
// Returns the form fields the browser posts to PayU.
export const initiatePayu = async (req, res) => {
  const { key, salt, url } = payuConfig();
  if (!key || !salt) return res.status(500).json({ message: "Online payment is not set up yet" });

  const order = await Order.findOne({ _id: req.body.orderId, user: req.user._id });
  if (!order) return res.status(404).json({ message: "Order not found" });
  if (order.paymentMethod !== "UPI") return res.status(400).json({ message: "This order is Cash on Delivery" });
  if (order.paymentStatus === "Paid") return res.status(400).json({ message: "This order is already paid" });
  if (order.status === "Cancelled") return res.status(400).json({ message: "This order was cancelled" });

  const txnid = `DN${Date.now()}${crypto.randomInt(1000, 9999)}`; // new id for every attempt
  const firstname = order.shippingAddress.fullName.replace(/[^A-Za-z ]/g, "").trim().split(" ")[0] || "Customer";
  const backendUrl = process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 5000}`;

  const params = {
    key,
    txnid,
    amount: order.totalPrice.toFixed(2),
    productinfo: `DecorNest Order ${order._id.toString().slice(-8).toUpperCase()}`,
    firstname,
    email: req.user.email,
    phone: order.shippingAddress.phone,
    udf1: order._id.toString(),
    surl: `${backendUrl}/api/payments/payu/callback`,
    furl: `${backendUrl}/api/payments/payu/callback`,
  };
  params.hash = requestHash(params, salt);

  order.set("payment.txnid", txnid);
  order.set("payment.error", undefined);
  await order.save();

  res.json({ action: url, params });
};

// POST /api/payments/payu/callback   (PayU sends the customer's browser here after payment)
export const payuCallback = async (req, res) => {
  const { key, salt } = payuConfig();
  const p = req.body || {};
  const clientUrl = process.env.CLIENT_URL || "http://localhost:3000";

  const order = p.txnid ? await Order.findOne({ "payment.txnid": p.txnid }) : null;
  if (!order) return res.redirect(303, `${clientUrl}/orders?payment=error`);

  if (order.paymentStatus === "Paid") {
    return res.redirect(303, `${clientUrl}/orders/${order._id}?payment=success`);
  }

  const hashOk = p.key === key && safeEqual(responseHash(p, salt), p.hash);
  const amountOk = Number(p.amount) === order.totalPrice;
  const success = hashOk && amountOk && p.status === "success" && p.udf1 === order._id.toString();

  if (success) {
    order.paymentStatus = "Paid";
    order.set({
      "payment.payuId": p.mihpayid,
      "payment.mode": p.mode,
      "payment.paidAt": new Date(),
      "payment.error": undefined,
    });
    if (order.status === "Pending") {
      order.status = "Confirmed";
      order.statusHistory.push({ status: "Confirmed", note: "Payment received", date: new Date() });
    }
  } else {
    order.paymentStatus = "Failed";
    order.set({
      "payment.payuId": p.mihpayid,
      "payment.error": !hashOk ? "Payment could not be verified" : p.error_Message || p.field9 || "Payment failed",
    });
  }
  await order.save();

  // Tell the customer if the payment worked (runs in background)
  User.findById(order.user).select("name email").then((user) => sendPaymentEmail(order, user)).catch(() => {});

  res.redirect(303, `${clientUrl}/orders/${order._id}?payment=${success ? "success" : "failed"}`);
};