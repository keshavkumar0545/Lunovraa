"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Icons";
import LoginPrompt from "@/components/LoginPrompt";
import OrderTracker from "./OrderTracker";
import { OrderStatusBadge, PaymentStatusBadge } from "./StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { api, formatDate, formatPrice, Order, PLACEHOLDER_IMG, shortId } from "@/lib/api";
import { SITE } from "@/lib/site";

export default function OrderDetail({ id }: { id: string }) {
  const params = useSearchParams();
  const { user, ready } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const payment = params.get("payment");

  const load = useCallback(() => {
    api<Order>(`/api/orders/${id}`)
      .then(setOrder)
      .catch((err) => setError(err.message));
  }, [id]);

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (!ready) return null;
  if (!user) return <div className="py-16 px-4"><LoginPrompt message="Please login to see this order." redirect={`/orders/${id}`} /></div>;
  if (error) return <p className="max-w-3xl mx-auto my-16 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3">{error}</p>;
  if (!order) return <div className="max-w-4xl mx-auto px-6 py-16 space-y-4">{[1, 2, 3].map((i) => <div key={i} className="h-40 bg-sand rounded-2xl animate-pulse" />)}</div>;

  // Orders can be cancelled until they are shipped. Paid orders are refunded automatically.
  const canCancel = ["Pending", "Confirmed"].includes(order.status);
  const isPaid = order.paymentStatus === "Paid";

  const cancel = async () => {
    const msg = isPaid
      ? `Cancel this order?\n\nYour payment of ${formatPrice(order.totalPrice)} will be refunded to your UPI account in ${SITE.refundDays}.`
      : "Are you sure you want to cancel this order?";
    if (!confirm(msg)) return;
    setBusy(true);
    try {
      setOrder(await api<Order>(`/api/orders/${order._id}/cancel`, { method: "PUT" }));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not cancel order");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
      <Link href="/orders" className="text-sm text-stone-500 hover:text-ink">← All orders</Link>

      {/* Messages after placing / paying */}
      {payment === "success" && order.paymentStatus === "Paid" && (
        <Banner tone="success" title="Thank you! Your order is confirmed." text={`We received your payment of ${formatPrice(order.totalPrice)}. We'll email you at every step of the delivery.`} />
      )}
      {order.paymentStatus === "Refunded" && (
        <Banner tone="info" title="Refund started" text={`${formatPrice(order.totalPrice)} is being refunded to your UPI account. It usually takes ${SITE.refundDays}.`} />
      )}

      <div className="card p-7">
        <div className="flex flex-wrap justify-between items-start gap-3 mb-9">
          <div>
            <p className="eyebrow mb-1">Order</p>
            <h1 className="font-display text-4xl font-semibold">{shortId(order._id)}</h1>
            <p className="text-sm text-stone-500 mt-1">Placed on {formatDate(order.createdAt)}</p>
          </div>
          <div className="flex gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>
        <OrderTracker order={order} />

        {canCancel && (
          <div className="flex flex-wrap items-center gap-4 mt-9 pt-6 border-t border-linen">
            <button onClick={cancel} disabled={busy} className="border border-rose-300 text-rose-700 px-6 py-2.5 rounded-full text-sm hover:bg-rose-50 disabled:opacity-60">
              {busy ? "Cancelling..." : "Cancel order"}
            </button>
            {isPaid && <span className="text-sm text-stone-500">Full refund if you cancel before it ships.</span>}
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="card p-7">
          <h2 className="eyebrow !text-ink mb-4 flex items-center gap-2"><Icon name="pin" className="w-4 h-4 text-brass-600" /> Delivery address</h2>
          <p className="font-medium">{order.shippingAddress.fullName}</p>
          <p className="text-stone-600 text-sm mt-1">{order.shippingAddress.street}</p>
          <p className="text-stone-600 text-sm">
            {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
          </p>
          <p className="text-stone-600 text-sm mt-2">{order.shippingAddress.phone}</p>
        </div>

        <div className="card p-7">
          <h2 className="eyebrow !text-ink mb-4 flex items-center gap-2"><Icon name="upi" className="w-4 h-4 text-brass-600" /> Payment</h2>
          <p className="font-medium">{order.paymentMethod === "COD" ? "Cash on Delivery" : "UPI (Razorpay)"}</p>
          <dl className="text-sm text-stone-600 mt-2 space-y-1">
            <div>Status: {order.paymentStatus}</div>
            {order.payment?.vpa && <div>Paid from: {order.payment.vpa}</div>}
            {order.payment?.paymentId && <div className="break-all">Payment ID: {order.payment.paymentId}</div>}
            {order.payment?.paidAt && <div>Paid on: {formatDate(order.payment.paidAt)}</div>}
            {order.payment?.refundedAt && <div>Refund started: {formatDate(order.payment.refundedAt)}</div>}
          </dl>
        </div>
      </div>

      <div className="card p-7">
        <h2 className="eyebrow !text-ink mb-5">Items</h2>
        <ul className="divide-y divide-linen">
          {order.items.map((item, i) => (
            <li key={i} className="flex gap-4 items-center py-4 first:pt-0">
              <img src={item.image || PLACEHOLDER_IMG} alt="" className="w-16 h-16 rounded-xl object-cover bg-sand" />
              <div className="flex-1">
                <p>{item.name}</p>
                <p className="text-sm text-stone-500">Qty {item.qty} × {formatPrice(item.price)}</p>
              </div>
              <p className="font-medium">{formatPrice(item.price * item.qty)}</p>
            </li>
          ))}
        </ul>
        <dl className="border-t border-linen mt-2 pt-4 space-y-1.5 text-sm text-stone-600">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.itemsPrice)}</dd></div>
          <div className="flex justify-between"><dt>Delivery</dt><dd>{order.deliveryCharge ? formatPrice(order.deliveryCharge) : <span className="text-emerald-700 font-medium">FREE</span>}</dd></div>
          <div className="flex justify-between items-baseline text-ink pt-2"><dt className="font-medium">Total</dt><dd className="font-display text-3xl font-semibold">{formatPrice(order.totalPrice)}</dd></div>
        </dl>
      </div>

      <div className="card p-7">
        <h2 className="eyebrow !text-ink mb-5">Order history</h2>
        <ol className="border-l border-linen ml-1.5 space-y-5">
          {[...order.statusHistory].reverse().map((h, i) => (
            <li key={i} className="pl-6 relative">
              <span className={`absolute -left-[5px] top-1.5 w-2.5 h-2.5 rounded-full ${i === 0 ? "bg-brass-500 ring-4 ring-brass-100" : "bg-stone-300"}`} />
              <p className="font-medium">{h.status}</p>
              {h.note && <p className="text-sm text-stone-600">{h.note}</p>}
              <p className="text-xs text-stone-400 mt-0.5">{formatDate(h.date)}</p>
            </li>
          ))}
        </ol>
      </div>

      <p className="text-center text-sm text-stone-500">
        Need help with this order? <Link href="/contact" className="text-brass-700 hover:underline">Contact us</Link>
      </p>
    </div>
  );
}

function Banner({ tone, title, text }: { tone: "success" | "info"; title: string; text: string }) {
  const styles = tone === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-900" : "bg-sky-50 border-sky-200 text-sky-900";
  return (
    <div className={`border rounded-2xl p-6 flex gap-4 items-start ${styles}`}>
      <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${tone === "success" ? "bg-emerald-600" : "bg-sky-600"} text-white`}>
        <Icon name={tone === "success" ? "check" : "refresh"} strokeWidth={2} />
      </span>
      <div>
        <p className="font-display text-2xl font-semibold">{title}</p>
        <p className="text-sm mt-1">{text}</p>
      </div>
    </div>
  );
}