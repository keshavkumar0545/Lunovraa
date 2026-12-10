"use client";
import { useEffect, useMemo, useState } from "react";
import AdminLogin from "@/components/admin/AdminLogin";
import CategoryForm from "@/components/admin/CategoryForm";
import Modal from "@/components/admin/Modal";
import OrdersManager from "@/components/admin/OrdersManager";
import ProductForm from "@/components/admin/ProductForm";
import ProductsManager from "@/components/admin/ProductsManager";
import UsersManager from "@/components/admin/UsersManager";
import { adminApi, AdminUser } from "@/lib/adminApi";
import { Category, Customer, formatPrice, Order } from "@/lib/api";
import { parseJSON, useStorage, writeStorage } from "@/lib/storage";

type PanelId = "orders" | "products" | "users" | "product" | "category";

const actions: { id: PanelId; title: string; desc: string; icon: string }[] = [
  { id: "orders", title: "Orders", desc: "Update order & payment status. The customer gets an email at every stage", icon: "🧾" },
  { id: "products", title: "Manage Products", desc: "Edit, update stock, hide or delete products", icon: "📦" },
  { id: "users", title: "Users", desc: "All registered users with their details and orders", icon: "👥" },
  { id: "product", title: "Add Product", desc: "Create a new product with images, price and stock", icon: "🛋️" },
  { id: "category", title: "Add Category", desc: "Create a category like Lighting or Wall Art", icon: "🗂️" },
];

const titles: Record<PanelId, string> = {
  orders: "Orders",
  products: "Manage Products",
  users: "Registered Users",
  product: "Add New Product",
  category: "Add New Category",
};

export default function AdminPage() {
  const rawUser = useStorage("admin_user");
  const user = useMemo(() => parseJSON<AdminUser | null>(rawUser, null), [rawUser]);
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [notice, setNotice] = useState("");
  const [stats, setStats] = useState({ products: 0, categories: 0, orders: 0, pending: 0, revenue: 0, users: 0, lowStock: 0 });
  const [statsKey, setStatsKey] = useState(0);
  const loadStats = () => setStatsKey((k) => k + 1);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    Promise.all([
      adminApi<{ total: number }>("/api/products?limit=1"),
      adminApi<Category[]>("/api/categories"),
      adminApi<Order[]>("/api/orders"),
      adminApi<Customer[]>("/api/users?role=user"),
      adminApi<{ total: number }>("/api/products/admin/list?stock=low&limit=1"),
      adminApi<{ total: number }>("/api/products/admin/list?stock=out&limit=1"),
    ])
      .then(([products, categories, orders, users, low, out]) => {
        if (cancelled) return;
        setStats({
          products: products.total,
          categories: categories.length,
          orders: orders.length,
          pending: orders.filter((o) => o.status === "Pending").length,
          revenue: orders.filter((o) => o.paymentStatus === "Paid").reduce((s, o) => s + o.totalPrice, 0),
          users: users.length,
          lowStock: low.total + out.total,
        });
      })
      .catch(() => {
        /* backend offline or token expired */
      });
    return () => {
      cancelled = true;
    };
  }, [user, statsKey]);

  const handleSuccess = (message: string) => {
    setPanel(null);
    setNotice(message);
    loadStats();
    setTimeout(() => setNotice(""), 4000);
  };

  const logout = () => {
    localStorage.removeItem("admin_token");
    writeStorage("admin_user", null);
  };

  if (rawUser === undefined) return null;
  if (!user) return <AdminLogin />;

  const statCards = [
    ["Total Orders", stats.orders],
    ["Pending Orders", stats.pending],
    ["Revenue (paid)", formatPrice(stats.revenue)],
    ["Customers", stats.users],
    ["Products", stats.products],
    ["Low / Out of Stock", stats.lowStock],
  ];

  return (
    <div className="min-h-screen bg-stone-50">
      <div className="bg-white border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-serif font-bold text-stone-900">Admin Dashboard</h1>
            <p className="text-stone-500">Welcome back, {user.name} 👋</p>
          </div>
          <button onClick={logout} className="self-start sm:self-auto border border-stone-300 text-stone-700 px-4 py-2 rounded-lg hover:bg-stone-100">
            Logout
          </button>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8">
        {notice && <div className="mb-6 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-3">✅ {notice}</div>}

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-10">
          {statCards.map(([label, value]) => (
            <div key={label} className="bg-white rounded-2xl p-5 shadow-sm">
              <p className="text-stone-500 text-sm">{label}</p>
              <p className="text-2xl font-bold text-stone-900 mt-1">{value}</p>
            </div>
          ))}
        </div>

        <h2 className="text-lg font-semibold text-stone-800 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
          {actions.map((a) => (
            <button
              key={a.id}
              onClick={() => setPanel(a.id)}
              className="relative text-left bg-white rounded-2xl p-6 shadow-sm border border-transparent transition hover:shadow-lg hover:border-amber-200 hover:-translate-y-1"
            >
              {a.id === "orders" && stats.pending > 0 && (
                <span className="absolute top-3 right-3 text-xs bg-rose-600 text-white px-2 py-0.5 rounded-full">{stats.pending} new</span>
              )}
              {a.id === "products" && stats.lowStock > 0 && (
                <span className="absolute top-3 right-3 text-xs bg-amber-500 text-white px-2 py-0.5 rounded-full">{stats.lowStock} low</span>
              )}
              <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-2xl mb-4">{a.icon}</div>
              <h3 className="font-semibold text-stone-900">{a.title}</h3>
              <p className="text-sm text-stone-500 mt-1">{a.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {panel && (
        <Modal title={titles[panel]} onClose={() => setPanel(null)} wide={["orders", "products", "users"].includes(panel)}>
          {panel === "orders" && <OrdersManager onChanged={loadStats} />}
          {panel === "products" && <ProductsManager onChanged={loadStats} />}
          {panel === "users" && <UsersManager currentAdminId={user._id} onChanged={loadStats} />}
          {panel === "product" && <ProductForm onSuccess={handleSuccess} />}
          {panel === "category" && <CategoryForm onSuccess={handleSuccess} />}
        </Modal>
      )}
    </div>
  );
}