"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import LoginPrompt from "@/components/LoginPrompt";
import OrderTracker from "./OrderTracker";
import { OrderStatusBadge, PaymentStatusBadge } from "./StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { api, formatDate, formatPrice, Order, PLACEHOLDER_IMG, shortId } from "@/lib/api";
import { startPayuPayment } from "@/lib/payu";

export default function OrderDetail({ id }: { id: string }) {
  const params = useSearchParams();
  const { user, ready } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const placed = params.get("placed");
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
  if (error) return <p className="max-w-3xl mx-auto my-16 bg-rose-50 text-rose-700 rounded-lg px-4 py-3">{error}</p>;
  if (!order) return <p className="text-center py-24 text-stone-500">Loading order...</p>;

  const canPay = order.paymentMethod === "UPI" && order.paymentStatus !== "Paid" && order.status !== "Cancelled";
  const canCancel = ["Pending", "Confirmed"].includes(order.status) && order.paymentStatus !== "Paid";

  const payNow = async () => {
    setBusy(true);
    try {
      await startPayuPayment(order._id);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not start payment");
      setBusy(false);
    }
  };

  const cancel = async () => {
    if (!confirm("Are you sure you want to cancel this order?")) return;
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
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <Link href="/orders" className="text-sm text-amber-700 hover:underline">← All orders</Link>

      {/* Messages after placing / paying */}
      {placed && order.paymentMethod === "COD" && (
        <Banner tone="success" icon="🎉" title="Order placed successfully!" text="You will pay in cash when the order is delivered." />
      )}
      {payment === "success" && order.paymentStatus === "Paid" && (
        <Banner tone="success" icon="✅" title="Payment successful!" text={`We received ${formatPrice(order.totalPrice)}. Your order is confirmed.`} />
      )}
      {(payment === "failed" || (canPay && order.paymentStatus === "Failed")) && (
        <Banner
          tone="error"
          icon="⚠️"
          title="Payment not completed"
          text={order.payment?.error || "Your UPI payment did not go through. You can try again below."}
        />
      )}

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <div className="flex flex-wrap justify-between items-start gap-3 mb-8">
          <div>
            <h1 className="text-2xl font-serif font-bold text-stone-900">Order {shortId(order._id)}</h1>
            <p className="text-sm text-stone-500">Placed on {formatDate(order.createdAt)}</p>
          </div>
          <div className="flex gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
          </div>
        </div>
        <OrderTracker order={order} />

        {(canPay || canCancel) && (
          <div className="flex flex-wrap gap-3 mt-8 pt-6 border-t border-stone-100">
            {canPay && (
              <button onClick={payNow} disabled={busy} className="bg-amber-700 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-amber-800 disabled:opacity-60">
                📱 Pay {formatPrice(order.totalPrice)} with UPI
              </button>
            )}
            {canCancel && (
              <button onClick={cancel} disabled={busy} className="border border-rose-300 text-rose-600 px-6 py-2.5 rounded-lg hover:bg-rose-50 disabled:opacity-60">
                Cancel Order
              </button>
            )}
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="font-semibold text-stone-900 mb-3">Delivery Address</h2>
          <p className="text-stone-800">{order.shippingAddress.fullName}</p>
          <p className="text-stone-600 text-sm">{order.shippingAddress.street}</p>
          <p className="text-stone-600 text-sm">
            {order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}
          </p>
          <p className="text-stone-600 text-sm mt-1">📞 {order.shippingAddress.phone}</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="font-semibold text-stone-900 mb-3">Payment</h2>
          <p className="text-stone-800">{order.paymentMethod === "COD" ? "💵 Cash on Delivery" : "📱 UPI (PayU)"}</p>
          <p className="text-sm text-stone-600 mt-1">Status: {order.paymentStatus}</p>
          {order.payment?.payuId && <p className="text-sm text-stone-600">PayU ID: {order.payment.payuId}</p>}
          {order.payment?.paidAt && <p className="text-sm text-stone-600">Paid on: {formatDate(order.payment.paidAt)}</p>}
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <h2 className="font-semibold text-stone-900 mb-4">Items</h2>
        <div className="space-y-3">
          {order.items.map((item, i) => (
            <div key={i} className="flex gap-3 items-center">
              <img src={item.image || PLACEHOLDER_IMG} alt="" className="w-16 h-16 rounded-lg object-cover" />
              <div className="flex-1">
                <p className="text-stone-800">{item.name}</p>
                <p className="text-sm text-stone-500">Qty: {item.qty} × {formatPrice(item.price)}</p>
              </div>
              <p className="font-medium">{formatPrice(item.price * item.qty)}</p>
            </div>
          ))}
        </div>
        <div className="border-t border-stone-200 mt-5 pt-4 space-y-1 text-stone-600">
          <div className="flex justify-between"><span>Items</span><span>{formatPrice(order.itemsPrice)}</span></div>
          <div className="flex justify-between"><span>Delivery Charges</span><span>{formatPrice(order.deliveryCharge)}</span></div>
          <div className="flex justify-between font-bold text-stone-900 text-lg pt-2"><span>Total</span><span>{formatPrice(order.totalPrice)}</span></div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm p-6">
        <h2 className="font-semibold text-stone-900 mb-4">Order History</h2>
        <ol className="border-l-2 border-stone-200 ml-2 space-y-4">
          {[...order.statusHistory].reverse().map((h, i) => (
            <li key={i} className="pl-5 relative">
              <span className={`absolute -left-[7px] top-1.5 w-3 h-3 rounded-full ${i === 0 ? "bg-amber-600" : "bg-stone-300"}`} />
              <p className="font-medium text-stone-800">{h.status}</p>
              {h.note && <p className="text-sm text-stone-600">{h.note}</p>}
              <p className="text-xs text-stone-400">{formatDate(h.date)}</p>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function Banner({ tone, icon, title, text }: { tone: "success" | "error"; icon: string; title: string; text: string }) {
  const styles = tone === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-rose-50 border-rose-200 text-rose-800";
  return (
    <div className={`border rounded-2xl p-5 flex gap-4 items-start ${styles}`}>
      <span className="text-3xl">{icon}</span>
      <div>
        <p className="text-lg font-semibold">{title}</p>
        <p className="text-sm">{text}</p>
      </div>
    </div>
  );
}