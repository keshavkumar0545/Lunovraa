"use client";
import Link from "next/link";
import { useState } from "react";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { clearCart, useCartItems } from "@/lib/cart";

// Checkout for everything in the cart
export default function CheckoutPage() {
  const items = useCartItems();
  const [placed, setPlaced] = useState(false);

  if (placed) return <p className="text-center py-24 text-stone-500">Order placed! Opening your order...</p>;
  if (items === null) return null;

  if (items.length === 0) {
    return (
      <div className="text-center py-24">
        <p className="text-stone-600 mb-4">Your cart is empty.</p>
        <Link href="/products" className="text-amber-700 font-medium hover:underline">Go shopping →</Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-serif font-bold text-stone-900 mb-8">Checkout</h1>
      <CheckoutForm
        lines={items.map((i) => ({ productId: i._id, name: i.name, image: i.image, price: i.price, qty: i.qty }))}
        redirectAfterLogin="/checkout"
        onOrderPlaced={() => {
          setPlaced(true);
          clearCart();
        }}
      />
    </div>
  );
}