"use client";
import { FormEvent, useEffect, useState } from "react";
import { adminApi } from "@/lib/adminApi";
import { formatDate, formatPrice, Order, OrderStatus, PaymentStatus, PLACEHOLDER_IMG, shortId } from "@/lib/api";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/StatusBadge";

const STATUSES: OrderStatus[] = ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
const PAYMENT_STATUSES: PaymentStatus[] = ["Pending", "Paid", "Failed", "Refunded"];

export default function OrdersManager({ onChanged }: { onChanged?: () => void }) {
  const [filter, setFilter] = useState<OrderStatus | "">("");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminApi<Order[]>(`/api/orders${filter ? `?status=${encodeURIComponent(filter)}` : ""}`)
      .then((data) => {
        if (cancelled) return;
        setOrders(data);
        setError("");
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load orders"));
    return () => {
      cancelled = true;
    };
  }, [filter, reloadKey]);

  const changeFilter = (s: OrderStatus | "") => {
    setFilter(s);
    setOrders(null);
  };

  const replace = (updated: Order) => {
    setOrders((list) => list?.map((o) => (o._id === updated._id ? updated : o)) ?? null);
    onChanged?.();
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2 mb-5">
        {(["", ...STATUSES] as const).map((s) => (
          <button
            key={s || "all"}
            onClick={() => changeFilter(s)}
            className={`text-sm px-3 py-1.5 rounded-full border ${filter === s ? "bg-amber-700 text-white border-amber-700" : "border-stone-300 hover:border-amber-700"}`}
          >
            {s || "All"}
          </button>
        ))}
        <button onClick={() => setReloadKey((k) => k + 1)} className="ml-auto text-sm text-amber-700 hover:underline">↻ Refresh</button>
      </div>

      {error && <p className="bg-rose-50 text-rose-700 rounded-lg px-4 py-3 mb-4">{error}</p>}
      {orders === null ? (
        <p className="text-stone-500">Loading orders...</p>
      ) : orders.length === 0 ? (
        <p className="text-stone-500 bg-stone-50 rounded-xl p-8 text-center">No orders here.</p>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <OrderRow
              key={order._id}
              order={order}
              open={openId === order._id}
              onToggle={() => setOpenId(openId === order._id ? null : order._id)}
              onUpdated={replace}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function OrderRow({ order, open, onToggle, onUpdated }: { order: Order; open: boolean; onToggle: () => void; onUpdated: (o: Order) => void }) {
  const [status, setStatus] = useState<OrderStatus>(order.status);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(order.paymentStatus);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true); // email the customer about this update
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const customer = typeof order.user === "object" ? order.user : null;
  const changed = status !== order.status || paymentStatus !== order.paymentStatus;

  const save = async () => {
    if (status === "Cancelled" && !confirm("Cancel this order? Stock will be added back.")) return;
    setSaving(true);
    setMsg("");
    try {
      const updated = await adminApi<Order>(`/api/orders/${order._id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status, paymentStatus, note, notify }),
      });
      onUpdated(updated);
      setStatus(updated.status);
      setPaymentStatus(updated.paymentStatus);
      setNote("");
      if (!notify) setMsg("✓ Saved (no email sent)");
      else if (updated.emailSent) setMsg(`✓ Saved · email sent to ${customer?.email}`);
      else setMsg("✓ Saved · ⚠️ email could not be sent (check SMTP settings in backend .env)");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="border border-stone-200 rounded-xl overflow-hidden">
      <button onClick={onToggle} className="w-full text-left px-4 py-3 flex flex-wrap items-center gap-x-6 gap-y-2 hover:bg-stone-50">
        <span className="font-semibold text-stone-800 w-28">{shortId(order._id)}</span>
        <span className="text-sm text-stone-500 w-44">{formatDate(order.createdAt)}</span>
        <span className="text-sm text-stone-700 flex-1 min-w-32">{customer?.name || order.shippingAddress.fullName}</span>
        <span className="text-sm text-stone-600 w-16">{order.paymentMethod}</span>
        <span className="font-semibold w-20">{formatPrice(order.totalPrice)}</span>
        <span className="flex gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </span>
        <span className="text-stone-400">{open ? "▲" : "▼"}</span>
      </button>

      {open && (
        <div className="border-t border-stone-200 p-4 grid md:grid-cols-3 gap-6 bg-stone-50/50">
          <div>
            <h4 className="font-semibold text-sm text-stone-900 mb-2">Items</h4>
            <div className="space-y-2">
              {order.items.map((item, i) => (
                <div key={i} className="flex gap-2 items-center text-sm">
                  <img src={item.image || PLACEHOLDER_IMG} alt="" className="w-10 h-10 rounded object-cover" />
                  <span className="flex-1">{item.name} × {item.qty}</span>
                  <span>{formatPrice(item.price * item.qty)}</span>
                </div>
              ))}
            </div>
            <p className="text-sm text-stone-600 mt-3">
              Items {formatPrice(order.itemsPrice)} + Delivery {formatPrice(order.deliveryCharge)} = <b>{formatPrice(order.totalPrice)}</b>
            </p>
          </div>

          <div className="text-sm">
            <h4 className="font-semibold text-stone-900 mb-2">Customer &amp; Address</h4>
            {customer && <p className="text-stone-600">{customer.email}</p>}
            <p className="text-stone-800 mt-1">{order.shippingAddress.fullName} · {order.shippingAddress.phone}</p>
            <p className="text-stone-600">{order.shippingAddress.street}</p>
            <p className="text-stone-600">{order.shippingAddress.city}, {order.shippingAddress.state} - {order.shippingAddress.pincode}</p>
            {order.payment?.payuId && <p className="text-stone-600 mt-2">PayU ID: {order.payment.payuId}</p>}
            {order.payment?.txnid && <p className="text-stone-600">Txn: {order.payment.txnid}</p>}
          </div>

          <div className="text-sm space-y-3">
            <h4 className="font-semibold text-stone-900">Update Order</h4>
            {order.status === "Cancelled" ? (
              <p className="text-stone-500">This order is cancelled and can&apos;t be changed.</p>
            ) : (
              <>
                <label className="block">
                  <span className="text-stone-600">Order status</span>
                  <select value={status} onChange={(e) => setStatus(e.target.value as OrderStatus)} className="w-full border border-stone-300 rounded-lg px-3 py-2 mt-1 bg-white">
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <label className="block">
                  <span className="text-stone-600">Payment status</span>
                  <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)} className="w-full border border-stone-300 rounded-lg px-3 py-2 mt-1 bg-white">
                    {PAYMENT_STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </label>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} placeholder="Note for customer (optional), e.g. courier & tracking no." className="w-full border border-stone-300 rounded-lg px-3 py-2" />
                <label className="flex items-center gap-2 cursor-pointer select-none">
                  <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="w-4 h-4 accent-amber-700" />
                  <span className="text-stone-700">📧 Email the customer about this update</span>
                </label>
                <button onClick={save} disabled={!changed || saving} className="w-full bg-amber-700 text-white font-semibold py-2 rounded-lg hover:bg-amber-800 disabled:opacity-50">
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </>
            )}
            {msg && <p className={msg.includes("⚠️") || !msg.startsWith("✓") ? "text-rose-600" : "text-emerald-700"}>{msg}</p>}
            {customer?.email && <SendEmail orderId={order._id} email={customer.email} />}
          </div>
        </div>
      )}
    </div>
  );
}

// Write any message to the customer (e.g. delay, courier details)
function SendEmail({ orderId, email }: { orderId: string; email: string }) {
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState("");

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setSending(true);
    setResult("");
    try {
      const res = await adminApi<{ message: string }>(`/api/orders/${orderId}/email`, {
        method: "POST",
        body: JSON.stringify({ subject, message }),
      });
      setResult(`✓ ${res.message}`);
      setSubject("");
      setMessage("");
    } catch (err) {
      setResult(err instanceof Error ? err.message : "Could not send email");
    } finally {
      setSending(false);
    }
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="w-full border border-amber-300 text-amber-800 py-2 rounded-lg hover:bg-amber-50">
        ✉️ Write an email to customer
      </button>
    );
  }

  return (
    <form onSubmit={send} className="border border-amber-200 bg-white rounded-lg p-3 space-y-2">
      <p className="text-stone-500">To: {email}</p>
      <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className="w-full border border-stone-300 rounded-lg px-3 py-2" />
      <textarea required value={message} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder="Message" className="w-full border border-stone-300 rounded-lg px-3 py-2" />
      <div className="flex gap-2">
        <button disabled={sending} className="flex-1 bg-amber-700 text-white py-2 rounded-lg disabled:opacity-60">{sending ? "Sending..." : "Send Email"}</button>
        <button type="button" onClick={() => setOpen(false)} className="border border-stone-300 px-3 rounded-lg">Close</button>
      </div>
      {result && <p className={result.startsWith("✓") ? "text-emerald-700" : "text-rose-600"}>{result}</p>}
    </form>
  );
}