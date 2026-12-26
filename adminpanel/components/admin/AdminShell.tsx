"use client";
import { ReactNode, useState } from "react";
import Icon, { IconName } from "./Icon";
import { AdminUser } from "@/lib/adminApi";

export type View = "dashboard" | "orders" | "requests" | "products" | "customers" | "categories" | "settings";

const NAV: { id: View; label: string; icon: IconName }[] = [
  { id: "dashboard", label: "Dashboard", icon: "dashboard" },
  { id: "orders", label: "Orders", icon: "orders" },
  { id: "requests", label: "Returns & Cancels", icon: "undo" },
  { id: "products", label: "Products", icon: "products" },
  { id: "categories", label: "Categories", icon: "categories" },
  { id: "customers", label: "Customers", icon: "customers" },
  { id: "settings", label: "Store Settings", icon: "store" },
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
    <div className="min-h-screen bg-[#faf9f7]">
      {/* Mobile overlay */}
      {menuOpen && <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setMenuOpen(false)} />}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#1f1c1a] text-stone-300 flex flex-col transition-transform lg:translate-x-0 ${
          menuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-20 flex items-center gap-3 px-5 border-b border-white/10">
          <div className="leading-tight">
            <img src="/brand/lunovra-lockup.png" alt="LUNOVRA" className="w-36 brightness-0 invert opacity-95" />
            <p className="text-[10px] uppercase tracking-[0.25em] text-indigo-300 mt-1.5">Admin Console</p>
          </div>
          <button onClick={() => setMenuOpen(false)} className="ml-auto lg:hidden text-gray-400" aria-label="Close menu">
            <Icon name="close" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500">Menu</p>
          {NAV.map((item) => {
            const active = view === item.id;
            const badge = badges[item.id];
            return (
              <button
                key={item.id}
                onClick={() => go(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  active ? "bg-white/10 text-white shadow-[inset_3px_0_0_#c09869]" : "hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon name={item.icon} />
                <span className="flex-1 text-left">{item.label}</span>
                {!!badge && (
                  <span className={`min-w-5 px-1.5 py-0.5 rounded-full text-[11px] font-semibold ${active ? "bg-indigo-400 text-[#1f1c1a]" : "bg-indigo-500 text-white"}`}>
                    {badge}
                  </span>
                )}
              </button>
            );
          })}

          {shopUrl && (
            <a href={shopUrl} target="_blank" rel="noreferrer" className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium hover:bg-white/5 hover:text-white mt-4">
              <Icon name="store" />
              <span className="flex-1 text-left">View Store ↗</span>
            </a>
          )}
        </nav>

        <div className="p-4 border-t border-white/10">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-indigo-500/20 text-indigo-200 font-semibold flex items-center justify-center">
              {user.name.charAt(0).toUpperCase()}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white font-medium truncate">{user.name}</p>
              <p className="text-xs text-gray-400 truncate">{user.email}</p>
            </div>
            <button onClick={onLogout} title="Logout" className="p-2 rounded-lg text-gray-400 hover:text-white hover:bg-white/5">
              <Icon name="logout" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-slate-200">
          <div className="h-20 px-4 sm:px-8 flex items-center gap-4">
            <button onClick={() => setMenuOpen(true)} className="lg:hidden p-2 -ml-2 rounded-lg hover:bg-slate-100" aria-label="Open menu">
              <Icon name="menu" />
            </button>
            <div className="flex-1 min-w-0">
              <h1 className="font-display text-xl sm:text-2xl text-slate-900 truncate">{title}</h1>
              {subtitle && <p className="text-xs sm:text-sm text-slate-500 truncate">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-2">{actions}</div>
          </div>
        </header>
        <main className="p-4 sm:p-8 max-w-[1400px] min-w-0">{children}</main>
      </div>
    </div>
  );
}

// Card used by every page
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`bg-white rounded-2xl border border-slate-200 shadow-[0_1px_2px_rgba(38,35,33,0.04)] ${className}`}>{children}</div>;
}

export const btnPrimary =
  "inline-flex items-center gap-2 bg-[#262321] text-white text-sm font-semibold px-4 py-2.5 rounded-lg hover:bg-indigo-700 disabled:opacity-50 shadow-sm transition";
export const btnSecondary =
  "inline-flex items-center gap-2 bg-white border border-stone-300 text-stone-700 text-sm font-medium px-4 py-2.5 rounded-lg hover:bg-stone-50 hover:border-stone-400 disabled:opacity-50 transition";
