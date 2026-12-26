"use client";
import Link from "next/link";
import { useState } from "react";
import CheckoutForm from "@/components/checkout/CheckoutForm";
import { clearCart, useCartItems } from "@/lib/cart";

// Checkout for everything in the cart
export default function CheckoutPage() {
  const items = useCartItems();
  const [placed, setPlaced] = useState(false);

  if (placed) return <p className="text-center py-28 text-stone-500">Payment successful! Opening your order...</p>;
  if (items === null) return null;

  if (items.length === 0) {
    return (
      <div className="lv-wrap lv-page lv-empty">
        <h1 className="lv-page-title">Your cart is empty</h1>
        <Link href="/products">Continue shopping</Link>
      </div>
    );
  }

  return (
    <div className="lv-wrap lv-page">
      <nav className="lv-crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <Link href="/cart">Cart</Link> / Checkout
      </nav>
      <h1 className="lv-page-title" style={{ marginBottom: 32 }}>Checkout</h1>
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
