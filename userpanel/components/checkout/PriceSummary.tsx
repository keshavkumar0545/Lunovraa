import { formatPrice } from "@/lib/api";

// Delivery is free, so the total is the price of the items
export default function PriceSummary({ itemsPrice, itemCount }: { itemsPrice: number; itemCount: number }) {
  return (
    <dl className="space-y-3 text-[15px]">
      <div className="flex justify-between text-stone-600">
        <dt>Subtotal ({itemCount} {itemCount === 1 ? "item" : "items"})</dt>
        <dd>{formatPrice(itemsPrice)}</dd>
      </div>
      <div className="flex justify-between text-stone-600">
        <dt>Delivery</dt>
        <dd className="text-emerald-700 font-medium">FREE</dd>
      </div>
      <div className="flex justify-between items-baseline border-t border-linen pt-4 mt-4">
        <dt className="font-medium">Total</dt>
        <dd className="font-display text-3xl font-semibold">{formatPrice(itemsPrice)}</dd>
      </div>
      <p className="text-xs text-stone-500 text-right">Inclusive of all taxes</p>
    </dl>
  );
}
