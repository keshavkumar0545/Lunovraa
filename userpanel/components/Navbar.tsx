"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import Icon, { Logo } from "./Icons";
import { useAuth } from "@/context/AuthContext";
import { useCartItems } from "@/lib/cart";

const LINKS = [
  { href: "/products", label: "Shop All" },
  { href: "/products?sort=newest", label: "New Arrivals" },
  { href: "/about", label: "Our Story" },
  { href: "/contact", label: "Contact" },
];

export default function Navbar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const cartCount = (useCartItems() || []).reduce((sum, i) => sum + i.qty, 0);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
    setOpen(false);
    setSearchOpen(false);
  };

  const handleLogout = () => {
    logout();
    setOpen(false);
    router.push("/");
  };

  return (
    <header className="sticky top-0 z-50">
      <div className="bg-ink text-ivory/90 text-[12px] tracking-[0.15em] uppercase text-center py-2 px-4">
        Free delivery across India<span className="hidden sm:inline"> · Secure UPI payments</span>
      </div>

      <div className="bg-ivory/95 backdrop-blur border-b border-linen">
        <nav className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center gap-6">
          <button className="lg:hidden -ml-1 p-2" onClick={() => setOpen(!open)} aria-label="Menu">
            <Icon name={open ? "close" : "menu"} className="w-6 h-6" />
          </button>

          <Link href="/" aria-label="LUNOVRA home" className="shrink-0">
            <Logo />
          </Link>

          <div className="hidden lg:flex items-center gap-8 ml-6 text-[14px] tracking-wide">
            {LINKS.map((l) => (
              <Link
                key={l.label}
                href={l.href}
                className="relative py-1 transition hover:text-brass-600 after:absolute after:left-0 after:-bottom-0.5 after:h-px after:w-0 after:bg-brass-500 after:transition-all hover:after:w-full"
              >
                {l.label}
              </Link>
            ))}
          </div>

          <div className="ml-auto flex items-center gap-1 sm:gap-2">
            {/* Search */}
            <form onSubmit={handleSearch} className="hidden md:flex items-center relative">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search décor..."
                className="w-44 xl:w-60 bg-white border border-linen rounded-full pl-4 pr-10 py-2 text-sm focus:outline-none focus:border-brass-400 focus:w-64 xl:focus:w-72 transition-all"
              />
              <button className="absolute right-3 text-stone-500 hover:text-ink" aria-label="Search">
                <Icon name="search" className="w-4 h-4" />
              </button>
            </form>
            <button className="md:hidden p-2" onClick={() => setSearchOpen(!searchOpen)} aria-label="Search">
              <Icon name="search" />
            </button>

            {user ? (
              <div className="hidden lg:flex items-center">
                <Link href="/orders" className="flex items-center gap-2 px-3 py-2 text-sm hover:text-brass-600" title="My Orders">
                  <Icon name="box" />
                  <span>Orders</span>
                </Link>
                <div className="relative group">
                  <button className="flex items-center gap-2 px-3 py-2 text-sm hover:text-brass-600">
                    <span className="w-7 h-7 rounded-full bg-brass-100 text-brass-800 text-xs font-semibold flex items-center justify-center">
                      {user.name.charAt(0).toUpperCase()}
                    </span>
                    <span>{user.name.split(" ")[0]}</span>
                  </button>
                  <div className="absolute right-0 top-full pt-2 hidden group-hover:block group-focus-within:block">
                    <div className="card w-48 py-2 shadow-lg text-sm">
                      <p className="px-4 py-2 text-xs text-stone-500 truncate">{user.email}</p>
                      <Link href="/orders" className="block px-4 py-2 hover:bg-sand">My Orders</Link>
                      <button onClick={handleLogout} className="w-full text-left px-4 py-2 hover:bg-sand text-rose-700">Logout</button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <Link href="/login" className="hidden lg:flex items-center gap-2 px-3 py-2 text-sm hover:text-brass-600">
                <Icon name="user" />
                <span>Login</span>
              </Link>
            )}

            <Link href="/cart" className="relative p-2 hover:text-brass-600" aria-label="Cart">
              <Icon name="bag" className="w-6 h-6" />
              {cartCount > 0 && (
                <span className="absolute top-0.5 right-0 min-w-[18px] h-[18px] px-1 bg-brass-500 text-white text-[10px] font-semibold rounded-full flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </Link>
          </div>
        </nav>

        {/* Mobile search */}
        {searchOpen && (
          <form onSubmit={handleSearch} className="md:hidden px-4 pb-3">
            <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search lamps, vases, wall art..." className="input !rounded-full !py-2.5" />
          </form>
        )}
      </div>

      {/* Mobile menu */}
      {open && (
        <div className="lg:hidden bg-ivory border-b border-linen shadow-lg">
          <div className="px-6 py-4 flex flex-col text-[15px]">
            {LINKS.map((l) => (
              <Link key={l.label} href={l.href} onClick={() => setOpen(false)} className="py-3 border-b border-linen/70">{l.label}</Link>
            ))}
            <Link href="/cart" onClick={() => setOpen(false)} className="py-3 border-b border-linen/70">Cart ({cartCount})</Link>
            {user ? (
              <>
                <Link href="/orders" onClick={() => setOpen(false)} className="py-3 border-b border-linen/70">My Orders</Link>
                <button onClick={handleLogout} className="py-3 text-left text-rose-700">Logout ({user.name.split(" ")[0]})</button>
              </>
            ) : (
              <div className="flex gap-3 pt-4">
                <Link href="/login" onClick={() => setOpen(false)} className="btn-outline flex-1 !py-2.5">Login</Link>
                <Link href="/register" onClick={() => setOpen(false)} className="btn-primary flex-1 !py-2.5">Register</Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}