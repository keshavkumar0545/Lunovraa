"use client";
import Link from "next/link";
import PriceSummary from "@/components/checkout/PriceSummary";
import QtySelector from "@/components/checkout/QtySelector";
import { formatPrice } from "@/lib/api";
import { removeFromCart, setCartQty, useCartItems } from "@/lib/cart";

export default function CartPage() {
  const items = useCartItems();

  if (items === null) return null;

  if (items.length === 0) {
    return (
      <div className="text-center py-24 px-4">
        <div className="text-6xl mb-4">🛒</div>
        <h1 className="text-2xl font-serif font-bold text-stone-900 mb-2">Your cart is empty</h1>
        <p className="text-stone-500 mb-6">Find something beautiful for your home.</p>
        <Link href="/products" className="bg-amber-700 text-white font-semibold px-8 py-3 rounded-lg hover:bg-amber-800">
          Start Shopping
        </Link>
      </div>
    );
  }

  const itemsPrice = items.reduce((sum, i) => sum + i.price * i.qty, 0);
  const itemCount = items.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-serif font-bold text-stone-900 mb-8">Shopping Cart</h1>
      <div className="grid lg:grid-cols-[1fr_340px] gap-8">
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item._id} className="bg-white rounded-2xl shadow-sm p-4 flex gap-4">
              <Link href={`/product/${item.slug || item._id}`}>
                <img src={item.image} alt={item.name} className="w-24 h-24 object-cover rounded-lg" />
              </Link>
              <div className="flex-1 min-w-0">
                <Link href={`/product/${item.slug || item._id}`} className="font-semibold text-stone-800 hover:text-amber-700 line-clamp-2">
                  {item.name}
                </Link>
                <p className="text-stone-900 font-bold mt-1">{formatPrice(item.price)}</p>
                <div className="flex items-center gap-4 mt-3">
                  <QtySelector qty={item.qty} max={item.stock || 20} onChange={(q) => setCartQty(item._id, q)} />
                  <button onClick={() => removeFromCart(item._id)} className="text-sm text-rose-600 hover:underline">Remove</button>
                </div>
              </div>
              <p className="font-semibold text-stone-900 whitespace-nowrap">{formatPrice(item.price * item.qty)}</p>
            </div>
          ))}
        </div>

        <aside className="bg-white rounded-2xl shadow-sm p-6 h-fit lg:sticky lg:top-28">
          <h2 className="text-lg font-semibold text-stone-900 mb-4">Price Details</h2>
          <PriceSummary itemsPrice={itemsPrice} itemCount={itemCount} />
          <Link href="/checkout" className="block text-center w-full bg-amber-700 text-white font-semibold py-3 rounded-lg hover:bg-amber-800 mt-6">
            Proceed to Checkout
          </Link>
          <Link href="/products" className="block text-center text-sm text-amber-700 hover:underline mt-3">Continue Shopping</Link>
        </aside>
      </div>
    </div>
  );
}