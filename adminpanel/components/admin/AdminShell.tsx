"use client";
import { ReactNode, useState } from "react";
import Icon, { IconName } from "./Icon";
import { AdminUser } from "@/lib/adminApi";

export type View = "dashboard" | "orders" | "products" | "customers" | "categories";

const NAV: { id: View; label: string; icon: IconName }[] = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "orders", label: "Orders", icon: "orders" },
  { id: "products", label: "Products", icon: "products" },
  { id: "categories", label: "Categories", icon: "categories" },
  { id: "customers", label: "Customers", icon: "customers" },
];

type Props = {
  user: AdminUser;
  view: View;
  onNavigate: (v: View) => void;
  badges?: Partial<Record<View, number>>;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  onLogout: () => void;
  children: ReactNode;
};

// Sidebar + top bar around every admin page
export default function AdminShell({ user, view, onNavigate, badges = {}, title, subtitle, actions, onLogout, children }: Props) {
  const [menuOpen, setMenuOpen] = useState(false);
  const shopUrl = process.env.NEXT_PUBLIC_SHOP_URL;

  const go = (v: View) => {
    onNavigate(v);
    setMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-stone-100">
      {/* Mobile overlay */}
      {menuOpen && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMenuOpen(false)} />}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-stone-950 text-stone-300 flex flex-col transition-transform lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 flex items-center gap-3 px-5 border-b border-white/10">
          <span className="w-9 h-9 rounded-lg bg-amber-600 text-white font-serif font-bold text-lg flex items-center justify-center">D</span>
          <div className="leading-tight">
            <p className="text-white font-semibold">DecorNest</p>
            <p className="text-xs text-stone-500">Admin Console</p>
          </div>
          <button onClick={() => setMenuOpen(false)} className="ml-auto lg:hidden text-stone-400" aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-stone-500">Menu</p>
          {NAV.map((item) => {
            const active = view === item.id;
            const badge = badges[item.id];
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  active ? "bg-amber-600 text-white shadow-sm" : "hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon name={item.icon} />
                <span className="flex-1 text-left">{item.label}</span>
                {!!badge && (
                  <span className={`min-w-5 px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${active ? "bg-white text-amber-700" : "bg-amber-600 text-white"}`}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}

          {shopUrl && (
            <a href={shopUrl} target="_blank" rel="noreferrer" className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium hover:bg-white/5 hover:text-white mt-4">
              <Icon name="store" />
              <span className="flex-1 text-left">View Store ↗</span>
            </a>
          )}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-stone-800 text-amber-400 font-semibold flex items-center justify-center">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white font-medium truncate">{user.name}</p>
              <p className="text-xs text-stone-500 truncate">{user.email}</p>
            </div>
            <button onClick={onLogout} title="Logout" className="p-2 rounded-lg text-stone-400 hover:text-white hover:bg-white/5">
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-stone-200">
          <div className="h-16 px-4 sm:px-8 flex items-center gap-4">
            <button onClick={() => setMenuOpen(true)} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-stone-100" aria-label="Open menu">
              <Icon name="menu" />
            </button>
            <div className="flex-1 min-w-0">
              <h1 className="text-lg sm:text-xl font-semibold text-stone-900 truncate">{title}</h1>
              {subtitle && <p className="text-xs sm:text-sm text-stone-500 truncate">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-2">{actions}</div>
          </div>
        </header>
        <main className="p-4 sm:p-8 max-w-[1400px]">{children}</main>
      </div>
    </div>
  );
}

// Card used by every page
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white rounded-xl border border-stone-200 shadow-sm ${className}`}>{children}</div>;
}

export const btnPrimary =
  "inline-flex items-center gap-2 bg-amber-600 text-white text-sm font-semibold px-4 py-2 rounded-lg hover:bg-amber-700 disabled:opacity-50 shadow-sm";
export const btnSecondary =
  "inline-flex items-center gap-2 bg-white border border-stone-300 text-stone-700 text-sm font-medium px-4 py-2 rounded-lg hover:bg-stone-50 disabled:opacity-50";