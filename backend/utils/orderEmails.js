import { sendEmail } from "./sendEmail.js";

const clientUrl = () => process.env.CLIENT_URL || "http://localhost:3000";
const rupee = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const orderNo = (order) => `#${order._id.toString().slice(-8).toUpperCase()}`;
const esc = (s = "") =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// Text for every stage of the order
const STATUS_TEXT = {
  Pending: {
    subject: "We received your order",
    heading: "Thank you for your order! 🎉",
    message: (o) =>
      o.paymentMethod === "UPI" && o.paymentStatus !== "Paid"
        ? "Your order is placed. Please complete the UPI payment so we can confirm it."
        : "Your order is placed. You will pay in cash when it is delivered. We will confirm it soon.",
  },
  Confirmed: {
    subject: "Order confirmed – payment received",
    heading: "Thank you for your order! 🎉",
    message: (o) =>
      o.paymentStatus === "Paid"
        ? `We received your UPI payment of ${rupee(o.totalPrice)}. Your order is confirmed and we are packing your items.`
        : "Good news! Your order is confirmed and we are packing your items.",
  },
  Shipped: { subject: "Your order has been shipped", heading: "Your order is on the way 🚚", message: () => "Your order has left our warehouse and is on its way to you." },
  "Out for Delivery": { subject: "Your order is out for delivery", heading: "Arriving today 📦", message: (o) => `Our delivery partner will reach you today. Please keep your phone (${o.shippingAddress.phone}) reachable.${o.paymentMethod === "COD" && o.paymentStatus !== "Paid" ? ` Please keep ${rupee(o.totalPrice)} ready for Cash on Delivery.` : ""}` },
  Delivered: { subject: "Your order has been delivered", heading: "Delivered 🏠", message: () => "Your order has been delivered. We hope you love your new decor! Thank you for shopping with DecorNest." },
  Cancelled: { subject: "Your order has been cancelled", heading: "Order cancelled", message: (o) => (o.paymentStatus === "Paid" || o.paymentStatus === "Refunded" ? `Your order has been cancelled. Your full payment of ${rupee(o.totalPrice)} is being refunded to the UPI account you paid from. It usually reaches you in 5–7 working days.` : "Your order has been cancelled. You have not been charged.") },
};

const PAYMENT_TEXT = {
  Paid: { subject: "Payment received", heading: "Payment successful ✅", message: (o) => `We received your payment of ${rupee(o.totalPrice)}. Thank you!` },
  Failed: { subject: "Payment failed", heading: "Payment not completed ⚠️", message: (o) => `Your UPI payment of ${rupee(o.totalPrice)} did not go through. No money was taken. You can try again from your order page.` },
  Refunded: { subject: "Refund processed", heading: "Refund processed 💸", message: (o) => `Your refund of ${rupee(o.totalPrice)} has been processed. It can take 5–7 working days to reach your account.` },
};

const STEPS = ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered"];
const STEP_LABEL = { Pending: "Placed", Confirmed: "Confirmed", Shipped: "Shipped", "Out for Delivery": "Out for delivery", Delivered: "Delivered" };

function progressHtml(order) {
  if (order.status === "Cancelled") return "";
  const current = STEPS.indexOf(order.status);
  const cells = STEPS.map((s, i) => {
    const done = i <= current;
    return `<td style="text-align:center;font-size:12px;color:${done ? "#065f46" : "#a8a29e"};padding:4px">
      <div style="width:26px;height:26px;line-height:26px;border-radius:13px;margin:0 auto 4px;background:${done ? "#10b981" : "#e7e5e4"};color:#fff;font-weight:bold">${done ? "✓" : i + 1}</div>
      ${STEP_LABEL[s]}</td>`;
  }).join("");
  return `<table width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0"><tr>${cells}</tr></table>`;
}

function layout({ order, user, heading, message, note }) {
  const a = order.shippingAddress;
  const items = order.items
    .map(
      (i) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #f5f5f4">${esc(i.name)} × ${i.qty}</td>
        <td style="padding:8px 0;border-bottom:1px solid #f5f5f4;text-align:right">${rupee(i.price * i.qty)}</td>
      </tr>`
    )
    .join("");

  return `<!DOCTYPE html><html><body style="margin:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#292524">
  <div style="max-width:600px;margin:0 auto;padding:24px">
    <div style="background:#92400e;color:#fff;padding:20px 24px;border-radius:12px 12px 0 0">
      <span style="font-size:24px;font-weight:bold;font-family:Georgia,serif">DecorNest</span>
    </div>
    <div style="background:#fff;padding:24px;border-radius:0 0 12px 12px">
      <p style="margin:0 0 8px">Hi ${esc(user?.name || a.fullName)},</p>
      <h2 style="margin:0 0 8px;font-size:22px">${esc(heading)}</h2>
      <p style="margin:0 0 4px;line-height:1.5">${esc(message)}</p>
      ${note ? `<p style="background:#fffbeb;border-left:4px solid #b45309;padding:10px 12px;margin:16px 0;white-space:pre-line">${esc(note)}</p>` : ""}
      ${progressHtml(order)}
      <p style="margin:16px 0 8px;font-weight:bold">Order ${orderNo(order)}</p>
      <table width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">
        ${items}
        <tr><td style="padding:6px 0;color:#57534e">Delivery</td><td style="text-align:right;color:#047857">${order.deliveryCharge ? rupee(order.deliveryCharge) : "FREE"}</td></tr>
        <tr><td style="padding:6px 0;font-weight:bold">Total</td><td style="text-align:right;font-weight:bold">${rupee(order.totalPrice)}</td></tr>
      </table>
      <p style="font-size:14px;color:#57534e;margin:16px 0">
        <b>Payment:</b> ${order.paymentMethod === "COD" ? "Cash on Delivery" : "UPI via Razorpay"} (${esc(order.paymentStatus)})<br/>
        <b>Deliver to:</b> ${esc(a.fullName)}, ${esc(a.street)}, ${esc(a.city)}, ${esc(a.state)} - ${esc(a.pincode)}
      </p>
      <a href="${clientUrl()}/orders/${order._id}" style="display:inline-block;background:#b45309;color:#fff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:bold">Track your order</a>
    </div>
    <p style="text-align:center;font-size:12px;color:#a8a29e;margin-top:16px">You received this email because you placed an order on DecorNest.</p>
  </div></body></html>`;
}

function textVersion({ order, user, heading, message, note }) {
  return [
    `Hi ${user?.name || order.shippingAddress.fullName},`,
    "",
    heading,
    message,
    note ? `\nNote: ${note}` : "",
    "",
    `Order ${orderNo(order)} · Total ${rupee(order.totalPrice)} · Status: ${order.status}`,
    `Track your order: ${clientUrl()}/orders/${order._id}`,
  ].join("\n");
}

function send(order, user, { subject, heading, message, note }) {
  if (!user?.email) return Promise.resolve(false);
  const data = { order, user, heading, message, note };
  return sendEmail({
    to: user.email,
    subject: `${subject} – Order ${orderNo(order)}`,
    html: layout(data),
    text: textVersion(data),
  }).catch(() => false);
}

// Email for the order's current status (placed, confirmed, shipped, ...)
export function sendOrderStatusEmail(order, user, note = "") {
  const t = STATUS_TEXT[order.status];
  if (!t) return Promise.resolve(false);
  return send(order, user, { subject: t.subject, heading: t.heading, message: t.message(order), note });
}

// Email for a payment change (Paid, Failed, Refunded)
export function sendPaymentEmail(order, user, note = "") {
  const t = PAYMENT_TEXT[order.paymentStatus];
  if (!t) return Promise.resolve(false);
  return send(order, user, { subject: t.subject, heading: t.heading, message: t.message(order), note });
}

// Any message the admin writes
export function sendCustomOrderEmail(order, user, subject, message) {
  return send(order, user, { subject, heading: subject, message, note: "" });
}