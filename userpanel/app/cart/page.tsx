"use client";
import Link from "next/link";
import QtySelector from "@/components/checkout/QtySelector";
import { formatPrice } from "@/lib/api";
import { removeFromCart, setCartQty, useCartItems } from "@/lib/cart";

// Cart page (same look as the LUNOVRA demo)
export default function CartPage() {
  const items = useCartItems();
  if (items === null) return null;

  const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0);

  return (
    <div className="lv-wrap lv-narrow lv-page">
      <h1 className="lv-page-title">Your cart</h1>

      {items.length === 0 ? (
        <div className="lv-empty">
          <p>Your cart is empty.</p>
          <Link href="/products">Continue shopping</Link>
        </div>
      ) : (
        <>
          <ul className="lv-cart-list">
            {items.map((item) => {
              const href = `/product/${item.slug || item._id}`;
              return (
                <li key={item._id}>
                  <Link href={href} className="lv-cart-img"><img src={item.image} alt="" /></Link>
                  <div className="lv-cart-info">
                    <Link href={href}>{item.name}</Link>
                    <Link href={href} className="lv-cart-view">View Product</Link>
                    <span className="lv-muted">{formatPrice(item.price)}</span>
                    <button className="lv-link" onClick={() => removeFromCart(item._id)}>Remove</button>
                  </div>
                  <QtySelector qty={item.qty} max={item.stock || 20} onChange={(q) => setCartQty(item._id, q)} />
                  <span className="lv-line-total">{formatPrice(item.price * item.qty)}</span>
                </li>
              );
            })}
          </ul>

          <div className="lv-cart-total">
            <p><span>Subtotal</span><strong>{formatPrice(subtotal)}</strong></p>
            <p className="lv-muted">Taxes included. Free delivery across India. Pay securely by UPI.</p>
            <Link href="/checkout" className="lv-btn lv-btn-block">Check out</Link>
            <p className="lv-center" style={{ marginTop: 14, fontSize: 14, display: "block" }}>
              <Link href="/products" className="lv-link">Continue shopping</Link>
            </p>
          </div>
        </>
      )}
    </div>
  );
}
