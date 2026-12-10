import { DELIVERY_CHARGE, formatPrice } from "@/lib/api";

export default function PriceSummary({ itemsPrice, itemCount }: { itemsPrice: number; itemCount: number }) {
  return (
    <div className="space-y-2 text-stone-600">
      <div className="flex justify-between">
        <span>Price ({itemCount} {itemCount === 1 ? "item" : "items"})</span>
        <span>{formatPrice(itemsPrice)}</span>
      </div>
      <div className="flex justify-between">
        <span>Delivery Charges</span>
        <span>{formatPrice(DELIVERY_CHARGE)}</span>
      </div>
      <div className="flex justify-between font-bold text-stone-900 text-lg border-t border-dashed border-stone-300 pt-3 mt-3">
        <span>Total Amount</span>
        <span>{formatPrice(itemsPrice + DELIVERY_CHARGE)}</span>
      </div>
    </div>
  );
}