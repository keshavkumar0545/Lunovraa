"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCartItems } from "@/lib/cart";

export default function Navbar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const cartCount = (useCartItems() || []).reduce((sum, i) => sum + i.qty, 0);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
    setOpen(false);
  };

  const handleLogout = () => {
    logout();
    setOpen(false);
    router.push("/");
  };

  return (
    <header className="bg-white shadow-sm sticky top-0 z-50">
      <div className="bg-amber-800 text-amber-50 text-center text-sm py-1.5">
        Flat ₹40 delivery on every order · Cash on Delivery &amp; UPI available ✨
      </div>
      <nav className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="text-2xl font-serif font-bold text-amber-800">
          DecorNest
        </Link>

        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-lg">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lamps, vases, wall art..."
            className="w-full border border-stone-300 rounded-l-lg px-4 py-2 focus:outline-none focus:border-amber-700"
          />
          <button className="bg-amber-700 text-white px-4 rounded-r-lg hover:bg-amber-800" aria-label="Search">🔍</button>
        </form>

        <div className="hidden md:flex items-center gap-5 text-stone-700">
          <Link href="/products" className="hover:text-amber-700">Shop</Link>
          <Link href="/cart" className="relative hover:text-amber-700">
            🛒 Cart
            {cartCount > 0 && (
              <span className="absolute -top-2 -right-4 bg-rose-600 text-white text-xs rounded-full px-1.5">{cartCount}</span>
            )}
          </Link>
          {user ? (
            <>
              <Link href="/orders" className="hover:text-amber-700">📦 My Orders</Link>
              <span className="text-sm text-stone-500">Hi, {user.name.split(" ")[0]}</span>
              <button onClick={handleLogout} className="border border-stone-300 px-3 py-1.5 rounded-lg hover:bg-stone-100 text-sm">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:text-amber-700">Login</Link>
              <Link href="/register" className="bg-amber-700 text-white px-4 py-2 rounded-lg hover:bg-amber-800">
                Register
              </Link>
            </>
          )}
        </div>

        <button className="md:hidden text-2xl" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? "✕" : "☰"}
        </button>
      </nav>

      {open && (
        <div className="md:hidden px-4 pb-4 flex flex-col gap-3 text-stone-700">
          <form onSubmit={handleSearch} className="flex">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search..."
              className="flex-1 border border-stone-300 rounded-l-lg px-4 py-2"
            />
            <button className="bg-amber-700 text-white px-4 rounded-r-lg">🔍</button>
          </form>
          <Link href="/products" onClick={() => setOpen(false)}>Shop</Link>
          <Link href="/cart" onClick={() => setOpen(false)}>Cart ({cartCount})</Link>
          {user ? (
            <>
              <Link href="/orders" onClick={() => setOpen(false)}>My Orders</Link>
              <button onClick={handleLogout} className="text-left">Logout ({user.name.split(" ")[0]})</button>
            </>
          ) : (
            <>
              <Link href="/login" onClick={() => setOpen(false)}>Login</Link>
              <Link href="/register" onClick={() => setOpen(false)}>Register</Link>
            </>
          )}
        </div>
      )}
    </header>
  );
}