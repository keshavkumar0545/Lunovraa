"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, MouseEvent, useEffect, useRef, useState } from "react";
import Icon from "./Icons";
import { useAuth } from "@/context/AuthContext";
import { api, Category } from "@/lib/api";
import { useCartItems } from "@/lib/cart";
import { categoryHref, groupCategories } from "@/lib/nav";

// Categories are loaded once and shared by every page
let categoriesRequest: Promise<Category[]> | null = null;
const loadCategories = () => (categoriesRequest ??= api<Category[]>("/api/categories").catch(() => []));

// Announcement bar + header (same look as the LUNOVRA demo)
export default function Navbar() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [categories, setCategories] = useState<Category[]>([]);
  const [drawer, setDrawer] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [toast, setToast] = useState("");
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cartCount = (useCartItems() || []).reduce((sum, i) => sum + i.qty, 0);
  const groups = groupCategories(categories);

  useEffect(() => {
    let alive = true;
    loadCategories().then((list) => alive && setCategories(list));
    return () => {
      alive = false;
    };
  }, []);

  // "Added to cart" message
  useEffect(() => {
    const onAdded = (e: Event) => {
      setToast(`${(e as CustomEvent<string>).detail} added to your cart`);
      if (toastTimer.current) clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(""), 3500);
    };
    window.addEventListener("cart:added", onAdded);
    return () => window.removeEventListener("cart:added", onAdded);
  }, []);

  // Close the menus when a link inside them is clicked
  const closeOnLink = (e: MouseEvent) => {
    if ((e.target as HTMLElement).closest("a")) {
      setDrawer(false);
      setAccountOpen(false);
    }
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
    setSearchOpen(false);
    setDrawer(false);
  };

  const handleLogout = () => {
    logout();
    setAccountOpen(false);
    setDrawer(false);
    router.push("/");
  };

  return (
    <>
      <div className="lv-announce">
        <p>Free delivery across India on every order</p>
        <p>Secure UPI payments by Razorpay · Easy cancellation</p>
      </div>

      <header className="lv-header">
        <div className="lv-header-row">
          <button className="lv-icon-btn lv-menu-btn" onClick={() => setDrawer(true)} aria-label="Open menu">
            <Icon name="menu" className="w-6 h-6" />
          </button>

          <Link href="/" className="lv-logo" aria-label="LUNOVRA home">
            <img src="/images/brand/lunovra-lockup.png" alt="LUNOVRA" width={1100} height={190} />
          </Link>

          <nav className="lv-nav" aria-label="Main">
            <ul>
              <li><Link href="/">Home</Link></li>
              {groups.map((g) => (
                <li key={g.label} className="lv-has-sub">
                  <button type="button" aria-haspopup="true">
                    {g.label} <Chevron />
                  </button>
                  <div className="lv-sub">
                    {g.items.map((c) => (
                      <Link key={c._id} href={categoryHref(c)}>{c.name}</Link>
                    ))}
                  </div>
                </li>
              ))}
              <li><Link href="/products">Shop All</Link></li>
              <li><Link href="/contact">Contact</Link></li>
            </ul>
          </nav>

          <div className="lv-actions">
            <button className="lv-icon-btn" onClick={() => setSearchOpen((o) => !o)} aria-label="Search">
              <Icon name="search" className="w-[21px] h-[21px]" />
            </button>

            {user ? (
              <div className="lv-account">
                <button className="lv-icon-btn" onClick={() => setAccountOpen((o) => !o)} aria-label="My account" aria-expanded={accountOpen}>
                  <Icon name="user" className="w-[21px] h-[21px]" />
                </button>
                {accountOpen && (
                  <div className="lv-account-menu" onClick={closeOnLink}>
                    <p>Hi, {user.name.split(" ")[0]}<br />{user.email}</p>
                    <Link href="/orders">My Orders</Link>
                    <button onClick={handleLogout}>Log out</button>
                  </div>
                )}
              </div>
            ) : (
              <Link href="/login" className="lv-icon-btn" aria-label="Log in">
                <Icon name="user" className="w-[21px] h-[21px]" />
              </Link>
            )}

            <Link href="/cart" className="lv-icon-btn" aria-label={`Cart, ${cartCount} items`}>
              <Icon name="bag" className="w-[21px] h-[21px]" />
              {cartCount > 0 && <span className="lv-count">{cartCount}</span>}
            </Link>
          </div>
        </div>

        {searchOpen && (
          <form onSubmit={handleSearch} className="lv-searchbar" role="search">
            <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search display stands, candle holders, lights..." aria-label="Search products" />
            <button className="lv-btn">Search</button>
          </form>
        )}
      </header>

      {/* Mobile menu */}
      <div className={`lv-drawer ${drawer ? "lv-open" : ""}`} aria-hidden={!drawer}>
        <div className="lv-drawer-scrim" onClick={() => setDrawer(false)} />
        <div className="lv-drawer-panel" onClick={closeOnLink}>
          <button className="lv-icon-btn lv-drawer-close" onClick={() => setDrawer(false)} aria-label="Close menu">
            <Icon name="close" className="w-6 h-6" />
          </button>
          <ul>
            <li><Link href="/">Home</Link></li>
            {groups.map((g) => (
              <li key={g.label}>
                <details>
                  <summary>{g.label}</summary>
                  <ul>
                    {g.items.map((c) => (
                      <li key={c._id}><Link href={categoryHref(c)}>{c.name}</Link></li>
                    ))}
                  </ul>
                </details>
              </li>
            ))}
            <li><Link href="/products">Shop All</Link></li>
            <li><Link href="/contact">Contact</Link></li>
            <li><Link href="/cart">Cart ({cartCount})</Link></li>
            {user ? (
              <>
                <li><Link href="/orders">My Orders</Link></li>
                <li><button className="lv-drawer-link" onClick={handleLogout}>Log out</button></li>
              </>
            ) : (
              <>
                <li><Link href="/login">Log in</Link></li>
                <li><Link href="/register">Create account</Link></li>
              </>
            )}
          </ul>
        </div>
      </div>

      <div className={`lv-toast ${toast ? "lv-show" : ""}`} role="status" aria-live="polite">
        <span>{toast}</span>
        <Link href="/cart">View cart</Link>
      </div>
    </>
  );
}

function Chevron() {
  return (
    <svg width="9" height="9" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <path d="m2 3.5 3 3 3-3" />
    </svg>
  );
}
