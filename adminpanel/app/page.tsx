"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import AdminLogin from "@/components/admin/AdminLogin";
import AdminShell, { btnPrimary, btnSecondary, Card, View } from "@/components/admin/AdminShell";
import CategoriesManager from "@/components/admin/CategoriesManager";
import Dashboard, { NavTarget } from "@/components/admin/Dashboard";
import Icon from "@/components/admin/Icon";
import Modal from "@/components/admin/Modal";
import OrdersManager from "@/components/admin/OrdersManager";
import ProductForm from "@/components/admin/ProductForm";
import ProductsManager from "@/components/admin/ProductsManager";
import RequestsManager from "@/components/admin/RequestsManager";
import SettingsManager from "@/components/admin/SettingsManager";
import UsersManager from "@/components/admin/UsersManager";
import { adminApi, AdminUser } from "@/lib/adminApi";
import { DashboardStats } from "@/lib/api";
import { parseJSON, useStorage, writeStorage } from "@/lib/storage";

const PAGES: Record<View, { title: string; subtitle: string }> = {
  dashboard: { title: "Dashboard Overview", subtitle: "LUNOVRA · Elegant Display. Timeless Spaces." },
  orders: { title: "Orders", subtitle: "Every order here is already paid by UPI. Update the status — the customer gets an email at each step." },
  requests: { title: "Returns & Cancellations", subtitle: "Approve or reject what customers asked for. Approving refunds them through Razorpay." },
  products: { title: "Products", subtitle: "Edit products, update stock, hide or feature them" },
  categories: { title: "Categories", subtitle: "Group your products, e.g. Lighting or Wall Art" },
  customers: { title: "Customers", subtitle: "Everyone who registered, with their orders and addresses" },
  settings: { title: "Store Settings", subtitle: "Footer, contact and business details shown on the website" },
};

export default function AdminPage() {
  const rawUser = useStorage("admin_user");
  const user = useMemo(() => parseJSON<AdminUser | null>(rawUser, null), [rawUser]);
  const [view, setView] = useState<View>("dashboard");
  const [target, setTarget] = useState<NavTarget | null>(null); // filter or order to open after a dashboard link
  const [navKey, setNavKey] = useState(0);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsKey, setStatsKey] = useState(0);
  const [addingProduct, setAddingProduct] = useState(false);
  const [productsKey, setProductsKey] = useState(0); // remounts the product list after adding one
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const refreshStats = () => setStatsKey((k) => k + 1);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    adminApi<DashboardStats>("/api/orders/stats")
      .then((s) => {
        if (cancelled) return;
        setStats(s);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Could not load dashboard";
        // Token expired or not an admin any more → back to the login screen
        if (/please login|session expired|admin access only|user not found/i.test(message)) {
          localStorage.removeItem("admin_token");
          writeStorage("admin_user", null);
        } else setError(message);
      });
    return () => {
      cancelled = true;
    };
  }, [user, statsKey]);

  const flash = (message: string) => {
    setNotice(message);
    setTimeout(() => setNotice(""), 4000);
  };

  const logout = useCallback(() => {
    localStorage.removeItem("admin_token");
    writeStorage("admin_user", null);
  }, []);

  const navigate = (v: View) => {
    setTarget(null);
    setView(v);
  };

  // Links from the dashboard can open a page with a filter already applied
  const openFromDashboard = (t: NavTarget) => {
    setTarget(t);
    setNavKey((k) => k + 1);
    setView(t.view);
    window.scrollTo({ top: 0 });
  };

  if (rawUser === undefined) return null;
  if (!user) return <AdminLogin />;

  const toShip = stats ? stats.orders.byStatus.Confirmed + stats.orders.byStatus.Pending : 0;
  const stockAlerts = stats ? stats.products.lowStock + stats.products.outOfStock : 0;

  const actions =
    view === "dashboard" ? (
      <button onClick={refreshStats} className={btnSecondary} aria-label="Refresh"><Icon name="refresh" className="w-4 h-4" /><span className="hidden sm:inline">Refresh</span></button>
    ) : view === "products" ? (
      <button onClick={() => setAddingProduct(true)} className={btnPrimary}><Icon name="plus" className="w-4 h-4" /><span className="hidden sm:inline">Add Product</span></button>
    ) : null;

  return (
    <AdminShell
      user={user}
      view={view}
      onNavigate={navigate}
      badges={{ orders: toShip, requests: stats?.openRequests || 0, products: stockAlerts }}
      title={PAGES[view].title}
      subtitle={PAGES[view].subtitle}
      actions={actions}
      onLogout={logout}
    >
      {notice && <p className="mb-5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-3 text-sm">✓ {notice}</p>}
      {error && <p className="mb-5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg px-4 py-3 text-sm">{error}</p>}

      {view === "dashboard" && (
        <Dashboard user={user} onNavigate={openFromDashboard} onAddProduct={() => setAddingProduct(true)} onLogout={logout} refreshKey={statsKey} />
      )}
      {view === "orders" && (
        <OrdersManager key={`o${navKey}`} onChanged={refreshStats} initialStatus={target?.orderStatus} initialOpenId={target?.orderId} />
      )}
      {view === "requests" && <RequestsManager onChanged={refreshStats} />}
      {view === "products" && (
        <Card className="p-5">
          <ProductsManager key={`${productsKey}-${navKey}`} onChanged={refreshStats} initialStock={target?.stock} />
        </Card>
      )}
      {view === "categories" && <CategoriesManager onChanged={refreshStats} />}
      {view === "customers" && (
        <Card className="p-5">
          <UsersManager currentAdminId={user._id} onChanged={refreshStats} />
        </Card>
      )}

      {view === "settings" && <SettingsManager />}

      {addingProduct && (
        <Modal title="Add New Product" onClose={() => setAddingProduct(false)}>
          <ProductForm
            onSuccess={(msg) => {
              setAddingProduct(false);
              flash(msg);
              setProductsKey((k) => k + 1);
              refreshStats();
            }}
          />
        </Modal>
      )}
    </AdminShell>
  );
}
