"use client";
import Link from "next/link";
import { FormEvent, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Icon from "@/components/Icons";
import LoginPrompt from "@/components/LoginPrompt";
import OrderTracker from "./OrderTracker";
import { OrderStatusBadge, PaymentStatusBadge } from "./StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { api, formatDate, formatPrice, Order, OrderRequest, PLACEHOLDER_IMG, shortId } from "@/lib/api";
import { useSite } from "@/components/SiteProvider";

export default function OrderDetail({ id }: { id: string }) {
  const SITE = useSite();
  const params = useSearchParams();
  const { user, ready } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const [now] = useState(() => Date.now());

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

  const isPaid = order.paymentStatus === "Paid";
  const req = order.request;
  const reqOpen = !!req && ["Pending", "Processing"].includes(req.status);

  // What the customer may ask for now (the store approves it before any refund)
  const canCancel = ["Pending", "Confirmed"].includes(order.status) && !reqOpen && req?.status !== "Approved";
  const returnUntil = returnDeadline(order, SITE.returnDays);
  const canReturn = order.status === "Delivered" && !!returnUntil && returnUntil.getTime() > now && !reqOpen && req?.status !== "Approved";
  const kind: RequestKind | null = canCancel ? "Cancel" : canReturn ? "Return" : null;

  return (
    <div className="max-w-4xl mx-auto px-6 py-12 space-y-6">
      <Link href="/orders" className="text-sm text-stone-500 hover:text-ink">← All orders</Link>

      {/* Messages after placing / paying */}
      {payment === "success" && order.paymentStatus === "Paid" && (
        <Banner tone="success" title="Thank you! Your order is confirmed." text={`We received your payment of ${formatPrice(order.totalPrice)}. We'll email you at every step of the delivery.`} />
      )}
      {req && <RequestBanner order={order} />}
      {order.paymentStatus === "Refunded" && req?.status !== "Approved" && (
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

        {kind && !asking && (
          <div className="flex flex-wrap items-center gap-4 mt-9 pt-6 border-t border-linen">
            <button
              onClick={() => setAsking(true)}
              className="border border-rose-300 text-rose-700 px-6 py-2.5 rounded-full text-sm hover:bg-rose-50"
            >
              {kind === "Cancel" ? "Cancel order" : "Request a return"}
            </button>
            <span className="text-sm text-stone-500">
              {kind === "Cancel"
                ? isPaid ? "Full refund once we approve, before it ships." : "Possible until the order ships."
                : `Possible until ${formatDate(returnUntil!.toISOString())}.`}
            </span>
          </div>
        )}
        {kind && asking && (
          <RequestForm
            order={order}
            kind={kind}
            onCancel={() => setAsking(false)}
            onSent={(o) => {
              setOrder(o);
              setAsking(false);
            }}
          />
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

type RequestKind = OrderRequest["kind"];

const REASONS: Record<RequestKind, string[]> = {
  Cancel: ["Ordered by mistake", "Found a better price elsewhere", "Delivery is taking too long", "Want to change the address or items", "Other"],
  Return: ["Item arrived damaged", "Item is defective or not working", "Different from what I ordered", "Doesn't look like the photos", "Other"],
};

// Returns are accepted for returnDays days after delivery
function returnDeadline(order: Order, returnDays: number) {
  const delivered = [...order.statusHistory].reverse().find((h) => h.status === "Delivered");
  return delivered ? new Date(new Date(delivered.date).getTime() + returnDays * 24 * 60 * 60 * 1000) : null;
}

function RequestForm({ order, kind, onCancel, onSent }: { order: Order; kind: RequestKind; onCancel: () => void; onSent: (o: Order) => void }) {
  const SITE = useSite();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const isReturn = kind === "Return";
  const needDetails = reason === "Other" || isReturn;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!reason) return setError("Please choose a reason.");
    if (reason === "Other" && !details.trim()) return setError("Please tell us a little more.");
    setBusy(true);
    setError("");
    try {
      onSent(await api<Order>(`/api/orders/${order._id}/request`, { method: "POST", body: JSON.stringify({ kind, reason, details: details.trim() }) }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send your request");
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="mt-9 pt-6 border-t border-linen space-y-5">
      <div>
        <p className="font-display text-2xl font-semibold">{isReturn ? "Request a return" : "Cancel this order"}</p>
        <p className="text-sm text-stone-500 mt-1">
          Our team will review your request, usually within 24 hours.
          {order.paymentStatus === "Paid" && ` Once approved, your refund of up to ${formatPrice(order.totalPrice)} goes back to your UPI account in ${SITE.refundDays}.`}
        </p>
      </div>

      <fieldset>
        <legend className="text-sm font-medium mb-2.5">Why do you want to {isReturn ? "return" : "cancel"} it?</legend>
        <div className="grid sm:grid-cols-2 gap-2">
          {REASONS[kind].map((r) => (
            <label
              key={r}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm cursor-pointer transition ${
                reason === r ? "border-brass-500 bg-brass-50/60 ring-2 ring-brass-100" : "border-linen hover:border-stone-300"
              }`}
            >
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-[#9a7533]" />
              {r}
            </label>
          ))}
        </div>
      </fieldset>

      {(needDetails || details) && (
        <label className="block text-sm font-medium">
          {isReturn ? "Tell us what happened" : "Tell us more"} {reason !== "Other" && <span className="text-stone-400 font-normal">(optional)</span>}
          <textarea
            rows={3}
            maxLength={500}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={isReturn ? "e.g. The glass on one candle holder was cracked when I opened the box." : ""}
            className="input mt-1.5 font-normal"
          />
          {isReturn && (
            <span className="block text-xs text-stone-500 font-normal mt-1.5">
              Please also email photos of the item to {SITE.email} with your order number {shortId(order._id)}.
            </span>
          )}
        </label>
      )}

      {error && <p className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-2.5 text-sm">{error}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="bg-rose-600 text-white font-medium px-6 py-2.5 rounded-full text-sm hover:bg-rose-700 disabled:opacity-60">
          {busy ? "Sending..." : isReturn ? "Send return request" : "Send cancellation request"}
        </button>
        <button type="button" onClick={onCancel} disabled={busy} className="px-6 py-2.5 rounded-full text-sm text-stone-600 hover:bg-sand">
          Keep my order
        </button>
      </div>
    </form>
  );
}

function RequestBanner({ order }: { order: Order }) {
  const SITE = useSite();
  const r = order.request!;
  const what = r.kind === "Return" ? "return" : "cancellation";
  if (r.status === "Pending" || r.status === "Processing")
    return (
      <Banner
        tone="wait"
        title={`${r.kind === "Return" ? "Return" : "Cancellation"} requested`}
        text={`You asked on ${formatDate(r.requestedAt)} · “${r.reason}”. Our team is reviewing it and will email you soon.${
          order.paymentStatus === "Paid" ? " Your refund starts as soon as we approve it." : ""
        }`}
      />
    );
  if (r.status === "Approved")
    return (
      <Banner
        tone="info"
        title={`Your ${what} is approved`}
        text={[
          r.refundAmount ? `${formatPrice(r.refundAmount)} is being refunded to your UPI account. It usually takes ${SITE.refundDays}.` : "",
          r.adminNote ? `Note from the store: ${r.adminNote}` : "",
        ].filter(Boolean).join(" ") || "We have processed your request."}
      />
    );
  return (
    <Banner
      tone="error"
      title={`Your ${what} request was not approved`}
      text={`${r.adminNote ? `Reason: ${r.adminNote}. ` : ""}Have a question? Contact us at ${SITE.email}.`}
    />
  );
}

const BANNER = {
  success: { box: "bg-emerald-50 border-emerald-200 text-emerald-900", dot: "bg-emerald-600", icon: "check" },
  info: { box: "bg-sky-50 border-sky-200 text-sky-900", dot: "bg-sky-600", icon: "refresh" },
  wait: { box: "bg-amber-50 border-amber-200 text-amber-900", dot: "bg-amber-500", icon: "clock" },
  error: { box: "bg-rose-50 border-rose-200 text-rose-900", dot: "bg-rose-600", icon: "close" },
} as const;

function Banner({ tone, title, text }: { tone: keyof typeof BANNER; title: string; text: string }) {
  const b = BANNER[tone];
  return (
    <div className={`border rounded-2xl p-6 flex gap-4 items-start ${b.box}`}>
      <span className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${b.dot} text-white`}>
        <Icon name={b.icon} strokeWidth={2} />
      </span>
      <div>
        <p className="font-display text-2xl font-semibold">{title}</p>
        <p className="text-sm mt-1">{text}</p>
      </div>
    </div>
  );
}
