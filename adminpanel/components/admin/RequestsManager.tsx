"use client";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { btnPrimary, btnSecondary, Card } from "./AdminShell";
import Icon from "./Icon";
import Modal from "./Modal";
import { adminApi } from "@/lib/adminApi";
import { customerOf, formatPrice, Order, PLACEHOLDER_IMG, shortId } from "@/lib/api";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/StatusBadge";

type Tab = "Pending" | "Approved" | "Rejected" | "All";
const TABS: Tab[] = ["Pending", "Approved", "Rejected", "All"];
type Counts = Record<Tab, number>;
type Decision = { order: Order; action: "approve" | "reject" };

const when = (iso?: string) =>
  iso
    ? new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" })
    : "";

// How long ago, e.g. "3 h ago"
function ago(iso: string) {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  if (m < 60) return `${m} min ago`;
  if (m < 60 * 24) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} d ago`;
}

type Props = { onChanged?: () => void };

// Customers ask to cancel or return an order → the admin approves (refund through Razorpay) or rejects
export default function RequestsManager({ onChanged }: Props) {
  const [tab, setTab] = useState<Tab>("Pending");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [counts, setCounts] = useState<Counts>({ Pending: 0, Approved: 0, Rejected: 0, All: 0 });
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [loadedKey, setLoadedKey] = useState("");
  const requestKey = `${tab}-${reloadKey}`;

  useEffect(() => {
    let cancelled = false;
    adminApi<{ orders: Order[]; counts: Counts }>(`/api/orders/requests?status=${tab}`)
      .then((data) => {
        if (cancelled) return;
        setOrders(data.orders);
        setCounts(data.counts);
        setError("");
        setLoadedKey(requestKey);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load requests");
        setLoadedKey(requestKey);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, requestKey]);

  const loading = loadedKey !== requestKey;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders || [];
    return (orders || []).filter((o) => {
      const c = customerOf(o);
      return [shortId(o._id), o._id, c?.name, c?.email, o.shippingAddress.fullName, o.shippingAddress.phone, o.request?.reason, o.payment?.paymentId]
        .some((v) => v?.toLowerCase().includes(q));
    });
  }, [orders, search]);

  const done = (message: string) => {
    setDecision(null);
    setNotice(message);
    setTimeout(() => setNotice(""), 6000);
    setReloadKey((k) => k + 1);
    onChanged?.();
  };

  return (
    <div className="space-y-5">
      {/* How it works */}
      <Card className="p-4 sm:p-5">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Icon name="info" className="h-5 w-5" />
          </span>
          <div className="text-sm text-slate-600">
            <p className="font-medium text-slate-800">Customers ask, you decide</p>
            <p className="mt-0.5">
              <b>Approve</b> sends the money back through Razorpay to the customer&apos;s UPI or bank (it reaches them in 5–7 business days) and
              puts the stock back. <b>Reject</b> keeps the order as it is. The customer gets an email either way.
            </p>
          </div>
        </div>
      </Card>

      {notice && <p className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-3 text-sm">✓ {notice}</p>}
      {error && <p className="bg-rose-50 border border-rose-200 text-rose-700 rounded-lg px-4 py-3 text-sm">{error}</p>}

      {/* Tabs + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {TABS.map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${
                tab === t ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t === "Pending" ? "Waiting" : t}
              <span
                className={`min-w-5 rounded-full px-1.5 text-[11px] font-semibold ${
                  t === "Pending" && counts.Pending ? "bg-amber-500 text-white" : "bg-slate-200 text-slate-600"
                }`}
              >
                {counts[t]}
              </span>
            </button>
          ))}
        </div>
        <label className="relative sm:w-72">
          <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order, customer, reason…"
            className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </label>
      </div>

      {/* List */}
      {loading && !orders ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-40 animate-pulse rounded-xl border border-slate-200 bg-white" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <Card className="flex flex-col items-center px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <Icon name="check" className="h-6 w-6" />
          </span>
          <p className="mt-3 font-medium text-slate-800">
            {search ? "Nothing matches your search" : tab === "Pending" ? "No requests waiting" : `No ${tab.toLowerCase()} requests`}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {tab === "Pending" && !search ? "When a customer asks to cancel or return an order, it shows up here." : "Try another tab."}
          </p>
        </Card>
      ) : (
        <div className={`space-y-3 transition-opacity ${loading ? "opacity-60" : ""}`}>
          {visible.map((o) => (
            <RequestCard key={o._id} order={o} onDecide={(action) => setDecision({ order: o, action })} />
          ))}
        </div>
      )}

      {decision && <DecisionModal decision={decision} onClose={() => setDecision(null)} onDone={done} />}
    </div>
  );
}

/* ============================== One request ============================== */

const REQ_BADGE: Record<string, string> = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Processing: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  Approved: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200",
};

function RequestCard({ order, onDecide }: { order: Order; onDecide: (a: "approve" | "reject") => void }) {
  const r = order.request!;
  const c = customerOf(order);
  const open = r.status === "Pending";
  const isReturn = r.kind === "Return";

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-4 p-4 sm:p-5 lg:flex-row">
        {/* Left: who / what / why */}
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
                isReturn ? "bg-violet-50 text-violet-700" : "bg-slate-100 text-slate-700"
              }`}
            >
              <Icon name={isReturn ? "undo" : "xCircle"} className="h-3.5 w-3.5" />
              {isReturn ? "Return" : "Cancellation"}
            </span>
            <span className="font-semibold text-slate-900">{shortId(order._id)}</span>
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.paymentStatus} />
            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${REQ_BADGE[r.status]}`}>
              {r.status === "Pending" ? "Waiting" : r.status}
            </span>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
            <span className="text-slate-800">
              <span className="font-medium">{c?.name || order.shippingAddress.fullName}</span>
              {c?.email && <span className="text-slate-500"> · {c.email}</span>}
            </span>
            <span className="text-slate-500">📞 {order.shippingAddress.phone}</span>
            <span className="text-slate-500" title={when(r.requestedAt)}>
              Asked {ago(r.requestedAt)}
            </span>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm">
            <p className="font-medium text-slate-800">“{r.reason}”</p>
            {r.details && <p className="mt-1 whitespace-pre-line text-slate-600">{r.details}</p>}
          </div>

          {/* Items */}
          <div className="flex flex-wrap gap-2">
            {order.items.map((it, i) => (
              <div key={i} className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white py-1 pl-1 pr-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={it.image || PLACEHOLDER_IMG} alt="" className="h-9 w-9 rounded-md object-cover" />
                <span className="max-w-44 truncate text-xs text-slate-700">{it.name}</span>
                <span className="text-xs text-slate-400">×{it.qty}</span>
              </div>
            ))}
          </div>

          {!open && (
            <div className={`rounded-lg px-3.5 py-2.5 text-sm ${r.status === "Approved" ? "bg-emerald-50 text-emerald-800" : r.status === "Rejected" ? "bg-rose-50 text-rose-800" : "bg-indigo-50 text-indigo-800"}`}>
              {r.status === "Approved" && (
                <p className="font-medium">
                  Approved {r.decidedAt && `on ${when(r.decidedAt)}`}
                  {r.refundAmount ? ` · ${formatPrice(r.refundAmount)} refunded` : " · nothing to refund"}
                  {order.payment?.refundId && <span className="font-normal opacity-80"> · Razorpay refund {order.payment.refundId}</span>}
                </p>
              )}
              {r.status === "Rejected" && <p className="font-medium">Rejected {r.decidedAt && `on ${when(r.decidedAt)}`}</p>}
              {r.status === "Processing" && <p className="font-medium">Being processed… refresh in a moment.</p>}
              {r.adminNote && <p className="mt-0.5">Your note: {r.adminNote}</p>}
            </div>
          )}
        </div>

        {/* Right: money + actions */}
        <div className="flex shrink-0 flex-col justify-between gap-4 border-t border-slate-100 pt-4 lg:w-60 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Order total</dt>
              <dd className="font-semibold text-slate-900">{formatPrice(order.totalPrice)}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Paid by</dt>
              <dd className="text-slate-800">{order.paymentMethod === "UPI" ? order.payment?.mode || "Razorpay" : "Cash on Delivery"}</dd>
            </div>
            {order.payment?.paymentId && (
              <div className="flex justify-between gap-3">
                <dt className="text-slate-500">Payment ID</dt>
                <dd className="truncate font-mono text-xs leading-5 text-slate-600" title={order.payment.paymentId}>
                  {order.payment.paymentId}
                </dd>
              </div>
            )}
            <div className="flex justify-between gap-3">
              <dt className="text-slate-500">Placed</dt>
              <dd className="text-slate-800">{new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</dd>
            </div>
          </dl>

          {open && (
            <div className="flex gap-2 lg:flex-col">
              <button onClick={() => onDecide("approve")} className={`${btnPrimary} flex-1 justify-center bg-emerald-600 hover:bg-emerald-700`}>
                <Icon name="check" className="h-4 w-4" />
                {order.paymentStatus === "Paid" ? "Approve & refund" : "Approve"}
              </button>
              <button onClick={() => onDecide("reject")} className={`${btnSecondary} flex-1 justify-center`}>
                <Icon name="close" className="h-4 w-4" />
                Reject
              </button>
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ============================== Approve / reject ============================== */

const field =
  "mt-1 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100";

function DecisionModal({ decision, onClose, onDone }: { decision: Decision; onClose: () => void; onDone: (msg: string) => void }) {
  const { order, action } = decision;
  const r = order.request!;
  const approve = action === "approve";
  const paid = order.paymentStatus === "Paid";
  const online = paid && !!order.payment?.paymentId;
  const [amount, setAmount] = useState(String(order.totalPrice));
  const [restock, setRestock] = useState(true);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const value = Number(amount);
  const amountOk = !paid || (value > 0 && value <= order.totalPrice);
  const partial = paid && amountOk && value < order.totalPrice;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (!approve && !note.trim()) return setErr("Please write a reason. The customer will see it.");
    if (approve && !amountOk) return setErr(`Refund must be between ₹1 and ${formatPrice(order.totalPrice)}`);
    setSaving(true);
    setErr("");
    try {
      const updated = await adminApi<Order & { emailSent?: boolean }>(`/api/orders/${order._id}/request`, {
        method: "PUT",
        body: JSON.stringify({
          action,
          note: note.trim(),
          ...(approve && paid ? { amount: value } : {}),
          ...(approve && r.kind === "Return" ? { restock } : {}),
        }),
      });
      const mail = updated.emailSent ? "customer emailed" : "⚠️ email could not be sent";
      onDone(
        approve
          ? `${shortId(order._id)} approved${updated.request?.refundAmount ? ` · ${formatPrice(updated.request.refundAmount)} refund started` : ""} · ${mail}`
          : `${shortId(order._id)} rejected · ${mail}`
      );
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Could not save");
      setSaving(false);
    }
  };

  const what = r.kind === "Return" ? "return" : "cancellation";

  return (
    <Modal title={`${approve ? "Approve" : "Reject"} ${what} · ${shortId(order._id)}`} onClose={saving ? () => {} : onClose}>
      <form onSubmit={submit} className="space-y-5">
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm">
          <p className="text-slate-500">Customer&apos;s reason</p>
          <p className="font-medium text-slate-800">“{r.reason}”</p>
          {r.details && <p className="mt-1 text-slate-600">{r.details}</p>}
        </div>

        {approve ? (
          <>
            {paid ? (
              <div>
                <label className="text-sm font-medium text-slate-700">
                  Refund amount
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 mt-0.5 -translate-y-1/2 text-slate-400">₹</span>
                    <input
                      type="number"
                      min={1}
                      max={order.totalPrice}
                      step="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className={`${field} pl-7 text-base font-semibold`}
                    />
                  </div>
                </label>
                <p className="mt-1.5 text-xs text-slate-500">
                  Full amount is {formatPrice(order.totalPrice)}. Lower it for a partial refund (e.g. to keep the delivery charge).
                  {partial && <b className="text-amber-700"> Partial refund of {formatPrice(value)}.</b>}
                </p>
                <p className={`mt-3 flex items-start gap-2 rounded-lg px-3 py-2.5 text-sm ${online ? "bg-indigo-50 text-indigo-800" : "bg-amber-50 text-amber-800"}`}>
                  <Icon name={online ? "card" : "cash"} className="mt-0.5 h-4 w-4 shrink-0" />
                  {online
                    ? `Razorpay sends the money back to the customer's ${order.payment?.mode || "UPI / bank"} right away. It reaches them in 5–7 business days.`
                    : "This was a Cash on Delivery order, so there is no online payment to refund. Pay the customer yourself; the order will be marked Refunded."}
                </p>
              </div>
            ) : (
              <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
                This order was not paid ({order.paymentStatus}), so there is nothing to refund.
              </p>
            )}

            {r.kind === "Return" ? (
              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="mt-0.5 h-4 w-4 accent-indigo-600" />
                <span>
                  <span className="font-medium text-slate-800">Put the items back in stock</span>
                  <span className="block text-slate-500">Untick if the returned item is damaged and can&apos;t be sold again.</span>
                </span>
              </label>
            ) : (
              <p className="text-sm text-slate-500">The order will be cancelled and its items go back in stock.</p>
            )}
          </>
        ) : (
          <p className="text-sm text-slate-600">
            The order stays as it is{r.kind === "Cancel" ? " and continues to be delivered" : ""}. Tell the customer why.
          </p>
        )}

        <label className="block text-sm font-medium text-slate-700">
          {approve ? "Note for the customer (optional)" : "Reason for the customer"}
          <textarea
            rows={3}
            maxLength={300}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={approve ? "e.g. Sorry for the trouble. Our courier will pick up the item in 2 days." : "e.g. The order has already been packed and handed to the courier."}
            className={field}
          />
        </label>

        {err && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{err}</p>}

        <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} disabled={saving} className={`${btnSecondary} justify-center`}>
            Back
          </button>
          <button
            type="submit"
            disabled={saving || (approve && !amountOk)}
            className={`${btnPrimary} justify-center ${approve ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"}`}
          >
            {saving
              ? approve && online
                ? "Refunding…"
                : "Saving…"
              : approve
                ? paid
                  ? `Approve & refund ${amountOk ? formatPrice(value) : ""}`
                  : "Approve"
                : "Reject request"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
