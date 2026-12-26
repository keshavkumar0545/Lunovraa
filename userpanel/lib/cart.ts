import { useMemo } from "react";
import { Product, PLACEHOLDER_IMG } from "./api";
import { parseJSON, useStorage, writeStorage } from "./storage";

// Cart is saved in the browser (localStorage) so guests can add items without login
export type CartItem = { _id: string; slug: string; name: string; price: number; image: string; stock: number; qty: number };

const CART_KEY = "decornest_cart";

function getCart(): CartItem[] {
  return parseJSON<CartItem[]>(localStorage.getItem(CART_KEY), []);
}

function save(cart: CartItem[]) {
  writeStorage(CART_KEY, JSON.stringify(cart));
}

// React hook: cart items (null while loading)
export function useCartItems(): CartItem[] | null {
  const raw = useStorage(CART_KEY);
  return useMemo(() => (raw === undefined ? null : parseJSON<CartItem[]>(raw, [])), [raw]);
}

export function addToCart(product: Product, qty = 1) {
  const cart = getCart();
  const existing = cart.find((item) => item._id === product._id);
  if (existing) {
    existing.qty = Math.min(existing.qty + qty, product.stock);
    existing.price = product.price;
    existing.stock = product.stock;
  } else {
    cart.push({
      _id: product._id,
      slug: product.slug,
      name: product.name,
      price: product.price,
      image: product.images?.[0]?.url || PLACEHOLDER_IMG,
      stock: product.stock,
      qty: Math.min(qty, product.stock),
    });
  }
  save(cart);
  // Lets the header show a small "Added to cart" message
  window.dispatchEvent(new CustomEvent("cart:added", { detail: product.name }));
}

export function setCartQty(productId: string, qty: number) {
  save(getCart().map((i) => (i._id === productId ? { ...i, qty: Math.max(1, Math.min(qty, i.stock || qty)) } : i)));
}

export function removeFromCart(productId: string) {
  save(getCart().filter((i) => i._id !== productId));
}

export function clearCart() {
  save([]);
}
