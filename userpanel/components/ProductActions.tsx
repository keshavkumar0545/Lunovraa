"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import QtySelector from "@/components/checkout/QtySelector";
import { Product } from "@/lib/api";
import { addToCart } from "@/lib/cart";

// Quantity + "Add to Cart" + "Buy Now" on the product page
export default function ProductActions({ product }: { product: Product }) {
  const router = useRouter();
  const [qty, setQty] = useState(1);
  const id = product.slug || product._id;

  if (product.stock <= 0) {
    return <p className="lv-notice">This piece is currently sold out. Please check back soon.</p>;
  }

  return (
    <div className="lv-buy-row">
      <QtySelector qty={qty} max={product.stock} onChange={setQty} />
      <button className="lv-btn" onClick={() => addToCart(product, qty)}>Add to Cart</button>
      <button className="lv-btn lv-btn-gold" onClick={() => router.push(`/buy/${id}?qty=${qty}`)}>Buy Now</button>
    </div>
  );
}
