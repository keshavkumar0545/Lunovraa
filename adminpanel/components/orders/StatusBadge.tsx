import { OrderStatus, PaymentStatus } from "@/lib/api";

const orderColors: Record<OrderStatus, string> = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Confirmed: "bg-sky-50 text-sky-700 ring-sky-600/20",
  Shipped: "bg-indigo-50 text-indigo-700 ring-indigo-600/20",
  "Out for Delivery": "bg-violet-50 text-violet-700 ring-violet-600/20",
  Delivered: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Cancelled: "bg-stone-100 text-stone-600 ring-stone-500/20",
};

const paymentColors: Record<PaymentStatus, string> = {
  Pending: "bg-amber-50 text-amber-700 ring-amber-600/20",
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  Failed: "bg-rose-50 text-rose-700 ring-rose-600/20",
  Refunded: "bg-stone-100 text-stone-600 ring-stone-500/20",
};

const base = "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ring-1 ring-inset whitespace-nowrap";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`${base} ${orderColors[status]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <span className={`${base} ${paymentColors[status]}`}>{status === "Paid" ? "✓ Paid" : status}</span>;
}
