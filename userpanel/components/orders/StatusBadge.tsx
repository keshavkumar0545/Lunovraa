import { OrderStatus, PaymentStatus } from "@/lib/api";

const orderColors: Record<OrderStatus, string> = {
  Pending: "bg-brass-50 text-brass-800 ring-brass-200",
  Confirmed: "bg-sky-50 text-sky-800 ring-sky-200",
  Shipped: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  "Out for Delivery": "bg-violet-50 text-violet-800 ring-violet-200",
  Delivered: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Cancelled: "bg-stone-100 text-stone-600 ring-stone-200",
};

const paymentColors: Record<PaymentStatus, string> = {
  Pending: "bg-brass-50 text-brass-800 ring-brass-200",
  Paid: "bg-emerald-50 text-emerald-800 ring-emerald-200",
  Failed: "bg-rose-50 text-rose-700 ring-rose-200",
  Refunded: "bg-stone-100 text-stone-600 ring-stone-200",
};

const base = "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium ring-1 ring-inset whitespace-nowrap";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`${base} ${orderColors[status]}`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current" />
      {status}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <span className={`${base} ${paymentColors[status]}`}>{status === "Paid" ? "✓ Paid" : `Payment ${status.toLowerCase()}`}</span>;
}
