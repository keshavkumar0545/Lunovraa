import { OrderStatus, PaymentStatus } from "@/lib/api";

const orderColors: Record<OrderStatus, string> = {
  Pending: "bg-yellow-100 text-yellow-800",
  Confirmed: "bg-blue-100 text-blue-800",
  Shipped: "bg-indigo-100 text-indigo-800",
  "Out for Delivery": "bg-purple-100 text-purple-800",
  Delivered: "bg-emerald-100 text-emerald-800",
  Cancelled: "bg-stone-200 text-stone-600",
};

const paymentColors: Record<PaymentStatus, string> = {
  Pending: "bg-yellow-100 text-yellow-800",
  Paid: "bg-emerald-100 text-emerald-800",
  Failed: "bg-rose-100 text-rose-700",
  Refunded: "bg-stone-200 text-stone-600",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${orderColors[status]}`}>{status}</span>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <span className={`px-3 py-1 rounded-full text-xs font-semibold ${paymentColors[status]}`}>Payment: {status}</span>;
}