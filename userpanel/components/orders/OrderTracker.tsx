import { Order } from "@/lib/api";

const STEPS = ["Pending", "Confirmed", "Shipped", "Out for Delivery", "Delivered"] as const;
const LABELS: Record<string, string> = {
  Pending: "Order Placed",
  Confirmed: "Confirmed",
  Shipped: "Shipped",
  "Out for Delivery": "Out for Delivery",
  Delivered: "Delivered",
};

// Progress bar showing where the order is
export default function OrderTracker({ order }: { order: Order }) {
  if (order.status === "Cancelled") {
    return (
      <div className="bg-stone-100 text-stone-700 rounded-xl px-5 py-4 font-medium">
        ❌ This order was cancelled
      </div>
    );
  }

  const current = STEPS.indexOf(order.status as (typeof STEPS)[number]);

  return (
    <ol className="grid grid-cols-5">
      {STEPS.map((step, i) => {
        const done = i <= current;
        return (
          <li key={step} className="relative flex flex-col items-center text-center">
            {i > 0 && (
              <span className={`absolute top-4 right-1/2 w-full h-1 -z-0 ${i <= current ? "bg-emerald-500" : "bg-stone-200"}`} />
            )}
            <span
              className={`relative z-10 w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold ${
                done ? "bg-emerald-500 text-white" : "bg-stone-200 text-stone-500"
              } ${i === current ? "ring-4 ring-emerald-100" : ""}`}
            >
              {done ? "✓" : i + 1}
            </span>
            <span className={`mt-2 text-xs sm:text-sm ${done ? "text-stone-900 font-medium" : "text-stone-400"}`}>
              {LABELS[step]}
            </span>
          </li>
        );
      })}
    </ol>
  );
}