"use client";
import Link from "next/link";
import Icon from "@/components/Icons";
import PriceSummary from "@/components/checkout/PriceSummary";
import QtySelector from "@/components/checkout/QtySelector";
import { formatPrice } from "@/lib/api";
import { removeFromCart, setCartQty, useCartItems } from "@/lib/cart";

export default function CartPage() {
  const items = useCartItems();

  if (items === null) return null;

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto text-center py-28 px-6">
        <span className="w-20 h-20 rounded-full bg-sand text-brass-600 flex items-center justify-center mx-auto mb-6">
          <Icon name="bag" className="w-9 h-9" />
        </span>
        <h1 className="font-display text-4xl font-semibold mb-3">Your cart is empty</h1>
        <p className="text-stone-500 mb-8">Find something beautiful for your home.</p>
        <Link href="/products" className="btn-primary">Start Shopping</Link>
      </div>
    );
  }

  const itemsPrice = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const itemCount = items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <p className="eyebrow mb-2">{itemCount} {itemCount === 1 ? "item" : "items"}</p>
      <h1 className="font-display text-5xl font-semibold mb-10">Your Cart</h1>

      <div className="grid lg:grid-cols-[1fr_360px] gap-10">
        <ul className="divide-y divide-linen border-y border-linen">
          {items.map((item) => (
            <li key={item._id} className="py-6 flex gap-5">
              <Link href={`/product/${item.slug || item._id}`} className="shrink-0">
                <img src={item.image} alt={item.name} className="w-24 h-28 sm:w-28 sm:h-32 object-cover rounded-xl bg-sand" />
              </Link>
              <div className="flex-1 min-w-0 flex flex-col">
                <div className="flex justify-between gap-4">
                  <Link href={`/product/${item.slug || item._id}`} className="font-display text-xl font-semibold leading-snug hover:text-brass-700 line-clamp-2">
                    {item.name}
                  </Link>
                  <p className="font-medium whitespace-nowrap">{formatPrice(item.price * item.qty)}</p>
                </div>
                <p className="text-sm text-stone-500 mt-1">{formatPrice(item.price)} each</p>
                <div className="flex items-center gap-5 mt-auto pt-3">
                  <QtySelector qty={item.qty} max={item.stock || 20} onChange={(q) => setCartQty(item._id, q)} />
                  <button onClick={() => removeFromCart(item._id)} className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-rose-700">
                    <Icon name="trash" className="w-4 h-4" /> Remove
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="card p-7 h-fit lg:sticky lg:top-32">
          <h2 className="font-display text-2xl font-semibold mb-5">Order Summary</h2>
          <PriceSummary itemsPrice={itemsPrice} itemCount={itemCount} />
          <Link href="/checkout" className="btn-primary w-full mt-7 !py-3.5">
            Checkout <Icon name="arrow" className="w-4 h-4" />
          </Link>
          <Link href="/products" className="block text-center text-sm text-stone-500 hover:text-ink mt-4">Continue shopping</Link>
          <div className="flex items-center justify-center gap-2 text-xs text-stone-500 mt-6 pt-5 border-t border-linen">
            <Icon name="lock" className="w-4 h-4" /> Secure UPI payment via Razorpay
          </div>
        </aside>
      </div>
    </div>
  );
}