"use client";
import { FormEvent, ReactNode, useEffect, useMemo, useState } from "react";
import { btnSecondary, Card } from "./AdminShell";
import Drawer from "./Drawer";
import Icon from "./Icon";
import { adminApi } from "@/lib/adminApi";
import { customerOf, formatDate, formatPrice, Order, OrderStatus, PLACEHOLDER_IMG, shortId } from "@/lib/api";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/StatusBadge";

const STATUSES: OrderStatus[] = ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered", "Cancelled"];
// What the admin can move an order to next
const NEXT_STEP: Partial<Record<OrderStatus, OrderStatus>> = {
  Pending: "Confirmed",
  Confirmed: "Shipped",
  Shipped: "Out for Delivery",
  "Out for Delivery": "Delivered",
};

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const shortTime = (iso: string) => new Date(iso).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });

type Props = { onChanged?: () => void; initialStatus?: OrderStatus; initialOpenId?: string };

export default function OrdersManager({ onChanged, initialStatus, initialOpenId }: Props) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | "">(initialStatus || "");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(initialOpenId || null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminApi<Order[]>("/api/orders")
      .then((data) => {
        if (cancelled) return;
        setOrders(data);
        setError("");
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load orders"));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { "": orders?.length || 0 };
    for (const o of orders || []) c[o.status] = (c[o.status] || 0) + 1;
    return c;
  }, [orders]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (orders || []).filter((o) => {
      if (filter && o.status !== filter) return false;
      if (!q) return true;
      const c = customerOf(o);
      return [shortId(o._id), o._id, c?.name, c?.email, o.shippingAddress.fullName, o.shippingAddress.phone, o.shippingAddress.city, o.payment?.paymentId]
        .some((v) => v?.toLowerCase().includes(q));
    });
  }, [orders, filter, search]);

  const open = orders?.find((o) => o._id === openId) || null;

  const replace = (updated: Order) => {
    setOrders((list) => list?.map((o) => (o._id === updated._id ? { ...updated, user: o.user } : o)) ?? null);
    onChanged?.();
  };

  const exportCsv = () => {
    const rows = [
      ["Order", "Date", "Customer", "Email", "Phone", "City", "Items", "Amount", "Payment", "Status", "Razorpay Payment ID"],
      ...visible.map((o) => [
        shortId(o._id),
        formatDate(o.createdAt),
        customerOf(o)?.name || o.shippingAddress.fullName,
        customerOf(o)?.email || "",
        o.shippingAddress.phone,
        o.shippingAddress.city,
        o.items.map((i) => `${i.name} x${i.qty}`).join("; "),
        o.totalPrice,
        o.paymentStatus,
        o.status,
        o.payment?.paymentId || "",
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  return (
    <Card className="overflow-hidden">
      {/* Status tabs */}
      <div className="flex gap-1 overflow-x-auto px-4 pt-3 border-b border-stone-200">
        {(["", ...STATUSES] as const).map((s) => (
          <button
            key={s || "all"}
            onClick={() => setFilter(s)}
            className={`whitespace-nowrap px-3 py-2.5 text-sm font-medium border-b-2 -mb-px transition ${
              filter === s ? "border-indigo-600 text-indigo-700" : "border-transparent text-stone-500 hover:text-stone-800"
            }`}
          >
            {s || "All orders"}
            <span className={`ml-2 text-xs px-1.5 py-0.5 rounded-full ${filter === s ? "bg-amber-100 text-amber-800" : "bg-stone-100 text-stone-600"}`}>
              {counts[s] || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Search + actions */}
      <div className="flex flex-wrap items-center gap-3 p-4 border-b border-stone-200">
        <div className="relative flex-1 min-w-60">
          <Icon name="search" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order no., customer, phone, city or payment ID..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-stone-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <button onClick={() => setReloadKey((k) => k + 1)} className={btnSecondary}><Icon name="refresh" className="w-4 h-4" />Refresh</button>
        <button onClick={exportCsv} disabled={!visible.length} className={btnSecondary}><Icon name="download" className="w-4 h-4" />Export CSV</button>
      </div>

      {error && <p className="m-4 bg-rose-50 text-rose-700 rounded-lg px-4 py-3 text-sm">{error}</p>}

      {orders === null ? (
        <div className="p-6 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <div key={i} className="h-12 bg-stone-100 rounded animate-pulse" />)}
        </div>
      ) : visible.length === 0 ? (
        <p className="p-12 text-center text-stone-500">No orders found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wide">
              <tr>
                <th className="text-left font-medium px-4 py-3">Order</th>
                <th className="text-left font-medium px-4 py-3">Date</th>
                <th className="text-left font-medium px-4 py-3">Customer</th>
                <th className="text-left font-medium px-4 py-3">Items</th>
                <th className="text-right font-medium px-4 py-3">Amount</th>
                <th className="text-left font-medium px-4 py-3">Payment</th>
                <th className="text-left font-medium px-4 py-3">Status</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {visible.map((o) => {
                const c = customerOf(o);
                const qty = o.items.reduce((s, i) => s + i.qty, 0);
                return (
                  <tr key={o._id} onClick={() => setOpenId(o._id)} className="hover:bg-indigo-50/40 cursor-pointer">
                    <td className="px-4 py-3 font-semibold text-stone-900">{shortId(o._id)}</td>
                    <td className="px-4 py-3 text-stone-600 whitespace-nowrap">
                      {shortDate(o.createdAt)}
                      <span className="block text-xs text-stone-400">{shortTime(o.createdAt)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-stone-800">{c?.name || o.shippingAddress.fullName}</p>
                      <p className="text-xs text-stone-500">{o.shippingAddress.city} · {o.shippingAddress.phone}</p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex -space-x-2">
                          {o.items.slice(0, 3).map((i, n) => (
                            <img key={n} src={i.image || PLACEHOLDER_IMG} alt="" className="w-8 h-8 rounded-md object-cover ring-2 ring-white" />
                          ))}
                        </div>
                        <span className="text-stone-500 text-xs">{qty} item{qty > 1 ? "s" : ""}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-stone-900">{formatPrice(o.totalPrice)}</td>
                    <td className="px-4 py-3"><PaymentStatusBadge status={o.paymentStatus} /></td>
                    <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                    <td className="px-4 py-3 text-stone-400"><Icon name="arrow" className="w-4 h-4" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {orders && (
        <p className="px-4 py-3 text-xs text-stone-500 border-t border-stone-200 bg-stone-50">
          Showing {visible.length} of {orders.length} orders · {formatPrice(visible.filter((o) => o.paymentStatus === "Paid").reduce((s, o) => s + o.totalPrice, 0))} paid
        </p>
      )}

      {open && <OrderDrawer key={open._id} order={open} onClose={() => setOpenId(null)} onUpdated={replace} />}
    </Card>
  );
}

function OrderDrawer({ order, onClose, onUpdated }: { order: Order; onClose: () => void; onUpdated: (o: Order) => void }) {
  const customer = customerOf(order);
  const a = order.shippingAddress;
  const [status, setStatus] = useState<OrderStatus>(NEXT_STEP[order.status] || order.status);
  const [note, setNote] = useState("");
  const [notify, setNotify] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const willRefund = status === "Cancelled" && order.paymentStatus === "Paid" && !!order.payment?.paymentId;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (status === order.status) return;
    if (status === "Cancelled" && !confirm(willRefund ? `Cancel this order and refund ${formatPrice(order.totalPrice)} to the customer?` : "Cancel this order?")) return;
    setSaving(true);
    setMsg("");
    try {
      const updated = await adminApi<Order & { emailSent?: boolean }>(`/api/orders/${order._id}/status`, {
        method: "PUT",
        body: JSON.stringify({ status, note, notify }),
      });
      onUpdated(updated);
      setNote("");
      setStatus(NEXT_STEP[updated.status] || updated.status);
      if (!notify) setMsg("✓ Saved (no email sent)");
      else if (updated.emailSent) setMsg(`✓ Saved · email sent to ${customer?.email}`);
      else setMsg("✓ Saved · ⚠️ email could not be sent (check SMTP settings)");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Drawer
      onClose={onClose}
      title={<span className="flex flex-wrap items-center gap-2">Order {shortId(order._id)} <OrderStatusBadge status={order.status} /> <PaymentStatusBadge status={order.paymentStatus} /></span>}
      subtitle={`Placed on ${formatDate(order.createdAt)}`}
    >
      {/* Customer asked to cancel / return */}
      {order.request && ["Pending", "Processing"].includes(order.request.status) && (
        <div className="mb-5 flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <Icon name="undo" className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <b>The customer asked to {order.request.kind === "Return" ? "return" : "cancel"} this order</b> · “{order.request.reason}”.
            Approve or reject it in <b>Returns &amp; Cancels</b> in the menu.
          </p>
        </div>
      )}

      {/* Update status */}
      <Section title="Update order">
        {order.status === "Cancelled" ? (
          <p className="text-sm text-stone-500">This order is cancelled and can&apos;t be changed.</p>
        ) : (
          <form onSubmit={save} className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {STATUSES.filter((s) => s !== "Pending").map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setStatus(s)}
                  className={`text-sm px-3 py-2 rounded-lg border transition ${
                    status === s
                      ? s === "Cancelled" ? "border-rose-500 bg-rose-50 text-rose-700 font-semibold" : "border-amber-500 bg-amber-50 text-amber-800 font-semibold"
                      : "border-stone-200 bg-white text-stone-600 hover:border-stone-300"
                  } ${order.status === s ? "ring-2 ring-offset-1 ring-stone-300" : ""}`}
                >
                  {s}
                  {order.status === s && <span className="block text-[10px] font-normal text-stone-400">current</span>}
                </button>
              ))}
            </div>
            {willRefund && (
              <p className="flex gap-2 text-sm bg-rose-50 text-rose-700 rounded-lg px-3 py-2">
                <Icon name="alert" className="w-4 h-4 mt-0.5 shrink-0" />
                Cancelling refunds {formatPrice(order.totalPrice)} to the customer&apos;s UPI account automatically.
              </p>
            )}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              placeholder="Note for the customer (optional) — e.g. courier name & tracking number"
              className="w-full text-sm border border-stone-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-sm text-stone-700 cursor-pointer select-none">
                <input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} className="w-4 h-4 accent-indigo-600" />
                Email the customer about this update
              </label>
              <button disabled={saving || status === order.status} className="bg-indigo-600 text-white text-sm font-semibold px-5 py-2 rounded-lg hover:bg-indigo-700 disabled:opacity-50">
                {saving ? "Saving..." : status === order.status ? "No change" : `Mark as ${status}`}
              </button>
            </div>
          </form>
        )}
        {msg && <p className={`text-sm mt-3 ${msg.startsWith("✓") && !msg.includes("⚠️") ? "text-emerald-700" : "text-rose-600"}`}>{msg}</p>}
      </Section>

      <div className="grid sm:grid-cols-2 gap-5">
        <Section title="Customer">
          <p className="font-medium text-stone-900">{customer?.name || a.fullName}</p>
          {customer?.email && <p className="text-sm text-stone-600 break-all">{customer.email}</p>}
          <p className="text-sm text-stone-600">{customer?.phone || a.phone}</p>
        </Section>
        <Section title="Delivery address">
          <p className="font-medium text-stone-900">{a.fullName} · {a.phone}</p>
          <p className="text-sm text-stone-600">{a.street}</p>
          <p className="text-sm text-stone-600">{a.city}, {a.state} - {a.pincode}</p>
        </Section>
      </div>

      <Section title={`Items (${order.items.reduce((s, i) => s + i.qty, 0)})`}>
        <ul className="divide-y divide-stone-100">
          {order.items.map((item, i) => (
            <li key={i} className="flex items-center gap-3 py-2.5">
              <img src={item.image || PLACEHOLDER_IMG} alt="" className="w-12 h-12 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-stone-800 truncate">{item.name}</p>
                <p className="text-xs text-stone-500">{item.qty} × {formatPrice(item.price)}</p>
              </div>
              <p className="text-sm font-semibold">{formatPrice(item.price * item.qty)}</p>
            </li>
          ))}
        </ul>
        <dl className="text-sm border-t border-stone-200 mt-2 pt-3 space-y-1">
          <div className="flex justify-between text-stone-600"><dt>Subtotal</dt><dd>{formatPrice(order.itemsPrice)}</dd></div>
          <div className="flex justify-between text-stone-600"><dt>Delivery</dt><dd>{order.deliveryCharge ? formatPrice(order.deliveryCharge) : "Free"}</dd></div>
          <div className="flex justify-between font-semibold text-stone-900 text-base pt-1"><dt>Total</dt><dd>{formatPrice(order.totalPrice)}</dd></div>
        </dl>
      </Section>

      <Section title="Payment">
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
          <dt className="text-stone-500">Method</dt><dd className="text-stone-800">{order.paymentMethod === "COD" ? "Cash on Delivery (old order)" : `UPI via Razorpay${order.payment?.mode ? ` (${order.payment.mode})` : ""}`}</dd>
          <dt className="text-stone-500">Status</dt><dd><PaymentStatusBadge status={order.paymentStatus} /></dd>
          {order.payment?.vpa && <><dt className="text-stone-500">Paid from</dt><dd className="text-stone-800">{order.payment.vpa}</dd></>}
          {order.payment?.paidAt && <><dt className="text-stone-500">Paid on</dt><dd className="text-stone-800">{formatDate(order.payment.paidAt)}</dd></>}
          {order.payment?.paymentId && <><dt className="text-stone-500">Payment ID</dt><dd className="font-mono text-xs text-stone-800 break-all">{order.payment.paymentId}</dd></>}
          {order.payment?.gatewayOrderId && <><dt className="text-stone-500">Razorpay order</dt><dd className="font-mono text-xs text-stone-800 break-all">{order.payment.gatewayOrderId}</dd></>}
          {order.payment?.refundId && <><dt className="text-stone-500">Refund ID</dt><dd className="font-mono text-xs text-stone-800 break-all">{order.payment.refundId}</dd></>}
          {order.payment?.refundedAt && <><dt className="text-stone-500">Refunded on</dt><dd className="text-stone-800">{formatDate(order.payment.refundedAt)}</dd></>}
        </dl>
      </Section>

      <Section title="Timeline">
        <ol className="relative border-l-2 border-stone-200 ml-1.5 space-y-4">
          {[...order.statusHistory].reverse().map((h, i) => (
            <li key={i} className="pl-5 relative">
              <span className={`absolute -left-[7px] top-1 w-3 h-3 rounded-full ring-4 ring-white ${i === 0 ? "bg-indigo-500" : "bg-stone-300"}`} />
              <p className="text-sm font-medium text-stone-800">{h.status}</p>
              {h.note && <p className="text-sm text-stone-600">{h.note}</p>}
              <p className="text-xs text-stone-400">{formatDate(h.date)}</p>
            </li>
          ))}
        </ol>
      </Section>

      {customer?.email && <SendEmail orderId={order._id} email={customer.email} />}
    </Drawer>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="bg-white rounded-xl border border-stone-200 p-5">
      <h4 className="text-xs font-semibold uppercase tracking-wide text-stone-500 mb-3">{title}</h4>
      {children}
    </section>
  );
}

// Write any message to the customer (e.g. delay, courier details)
function SendEmail({ orderId, email }: { orderId: string; email: string }) {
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

  const input = "w-full text-sm border border-stone-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500";

  return (
    <Section title="Email the customer">
      <form onSubmit={send} className="space-y-2">
        <p className="text-sm text-stone-500 flex items-center gap-2"><Icon name="mail" className="w-4 h-4" /> To: {email}</p>
        <input required value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" className={input} />
        <textarea required value={message} onChange={(e) => setMessage(e.target.value)} rows={3} placeholder="Message" className={input} />
        <div className="flex items-center justify-between gap-3">
          {result ? <p className={`text-sm ${result.startsWith("✓") ? "text-emerald-700" : "text-rose-600"}`}>{result}</p> : <span />}
          <button disabled={sending} className="bg-stone-900 text-white text-sm font-semibold px-5 py-2 rounded-lg hover:bg-stone-800 disabled:opacity-60">
            {sending ? "Sending..." : "Send email"}
          </button>
        </div>
      </form>
    </Section>
  );
}
