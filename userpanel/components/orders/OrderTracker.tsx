import { Order } from "@/lib/api";

const STEPS = ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered"] as const;
const LABELS: Record<string, string> = {
  Pending: "Placed",
  Confirmed: "Confirmed",
  Shipped: "Shipped",
  "Out for Delivery": "Out for delivery",
  Delivered: "Delivered",
};

// Progress bar showing where the order is
export default function OrderTracker({ order }: { order: Order }) {
  if (order.status === "Cancelled") {
    return <div className="bg-sand text-stone-700 rounded-xl px-5 py-4 text-center">This order was cancelled</div>;
  }

  const current = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  return (
    <ol className="grid grid-cols-5">
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="relative flex flex-col items-center text-center">
            {i > 0 && <span className={`absolute top-4 right-1/2 w-full h-0.5 ${i <= current ? "bg-ink" : "bg-linen"}`} />}
            <span
              className={`relative z-10 w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium transition ${
                done ? "bg-ink text-ivory" : "bg-white border border-linen text-stone-400"
              } ${i === current ? "ring-4 ring-brass-100" : ""}`}
            >
              {done ? "✓" : i + 1}
            </span>
            <span className={`mt-2.5 text-[11px] sm:text-sm ${done ? "text-ink font-medium" : "text-stone-400"}`}>{LABELS[step]}</span>
          </li>
        );
      })}
    </ol>
  );
}
