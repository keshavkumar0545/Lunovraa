import crypto from "crypto";
import Razorpay from "razorpay";

// Razorpay client (null until RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are in .env)
let client = null;
export const razorpay = () => {
  const { RAZORPAY_KEY_ID: key_id, RAZORPAY_KEY_SECRET: key_secret } = process.env;
  if (!key_id || !key_secret) return null;
  if (!client) client = new Razorpay({ key_id, key_secret });
  return client;
};

export const hmac = (secret, data) => crypto.createHmac("sha256", secret).update(data).digest("hex");
export const safeEqual = (a = "", b = "") =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const toPaise = (rupees) => Math.round(Number(rupees) * 100); // ₹1 = 100 paise
export const gatewayError = (err) => err?.error?.description || err?.message || "Payment service error";

// Refunds the full amount of a Razorpay payment. Returns the refund, or throws.
export async function refundPayment(paymentId, rupees, notes = {}) {
  const rz = razorpay();
  if (!rz) throw new Error("Razorpay keys are missing in .env");
  return rz.payments.refund(paymentId, { amount: toPaise(rupees), speed: "normal", notes });
}

// Refunds a paid order (used when an order is cancelled). Updates the order but does not save it.
// Returns true if a refund was made, false if there was nothing to refund.
export async function refundOrder(order, reason) {
  if (order.paymentStatus !== "Paid" || !order.payment?.paymentId) return false;
  const refund = await refundPayment(order.payment.paymentId, order.totalPrice, {
    orderId: order._id.toString(),
    reason: String(reason || "Order cancelled").slice(0, 200),
  });
  order.paymentStatus = "Refunded";
  order.set("payment.refundId", refund.id);
  order.set("payment.refundedAt", new Date());
  return true;
}