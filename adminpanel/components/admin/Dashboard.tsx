"use client";
import { Card } from "./AdminShell";
import Icon, { IconName } from "./Icon";
import { OrderStatusBadge } from "@/components/orders/StatusBadge";
import { customerOf, DashboardStats, formatPrice, OrderStatus, PLACEHOLDER_IMG, shortId } from "@/lib/api";
import { View } from "./AdminShell";

const STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: "bg-amber-400",
  Confirmed: "bg-sky-500",
  Shipped: "bg-indigo-500",
  "Out for Delivery": "bg-violet-500",
  Delivered: "bg-emerald-500",
  Cancelled: "bg-stone-400",
};

const shortDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function Dashboard({ stats, onNavigate }: { stats: DashboardStats | null; onNavigate: (v: View) => void }) {
  if (!stats) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-32 rounded-xl bg-white border border-stone-200 animate-pulse" />
        ))}
      </div>
    );
  }

  const toShip = stats.orders.byStatus.Confirmed + stats.orders.byStatus.Pending;
  const weekRevenue = stats.last7Days.reduce((s, d) => s + d.revenue, 0);
  const maxDay = Math.max(1, ...stats.last7Days.map((d) => d.revenue));
  const statusTotal = Math.max(1, Object.values(stats.orders.byStatus).reduce((a, b) => a + b, 0));

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <Kpi icon="rupee" tone="emerald" label="Total Revenue" value={formatPrice(stats.revenue.total)} sub={`${formatPrice(stats.revenue.today)} today`} />
        <Kpi icon="orders" tone="sky" label="Total Orders" value={stats.orders.total} sub={`${stats.orders.today} today`} onClick={() => onNavigate("orders")} />
        <Kpi icon="truck" tone="amber" label="Ready to Ship" value={toShip} sub="Paid, waiting to be shipped" onClick={() => onNavigate("orders")} highlight={toShip > 0} />
        <Kpi icon="customers" tone="violet" label="Customers" value={stats.customers.total} sub={`+${stats.customers.last30Days} in last 30 days`} onClick={() => onNavigate("customers")} />
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        {/* Revenue chart */}
        <Card className="xl:col-span-2 p-6">
          <div className="flex flex-wrap items-end justify-between gap-2 mb-6">
            <div>
              <h3 className="font-semibold text-stone-900">Revenue · last 7 days</h3>
              <p className="text-sm text-stone-500">Paid orders only</p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-stone-900">{formatPrice(weekRevenue)}</p>
              <p className="text-xs text-stone-500">{formatPrice(stats.revenue.last30Days)} in last 30 days</p>
            </div>
          </div>
          <div className="h-56 flex items-end gap-3">
            {stats.last7Days.map((d) => {
              const h = Math.round((d.revenue / maxDay) * 100);
              const day = new Date(`${d.date}T00:00:00`);
              return (
                <div key={d.date} className="flex-1 h-full flex flex-col items-center justify-end gap-2 group">
                  <span className="text-[11px] font-medium text-stone-600 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                    {formatPrice(d.revenue)} · {d.orders}
                  </span>
                  <div className="w-full max-w-14 bg-stone-100 rounded-md flex-1 flex items-end overflow-hidden">
                    <div className="w-full bg-gradient-to-t from-amber-600 to-amber-400 rounded-md transition-all" style={{ height: `${Math.max(h, d.revenue ? 4 : 0)}%` }} />
                  </div>
                  <span className="text-xs text-stone-500">{day.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Order status breakdown */}
        <Card className="p-6">
          <h3 className="font-semibold text-stone-900 mb-1">Orders by status</h3>
          <p className="text-sm text-stone-500 mb-5">{stats.orders.total} orders in total</p>
          <div className="flex h-3 rounded-full overflow-hidden bg-stone-100 mb-5">
            {(Object.keys(stats.orders.byStatus) as OrderStatus[]).map((s) => (
              <div key={s} className={STATUS_COLORS[s]} style={{ width: `${(stats.orders.byStatus[s] / statusTotal) * 100}%` }} />
            ))}
          </div>
          <ul className="space-y-3">
            {(Object.keys(stats.orders.byStatus) as OrderStatus[]).map((s) => (
              <li key={s} className="flex items-center gap-3 text-sm">
                <span className={`w-2.5 h-2.5 rounded-full ${STATUS_COLORS[s]}`} />
                <span className="flex-1 text-stone-600">{s}</span>
                <span className="font-semibold text-stone-900">{stats.orders.byStatus[s]}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="grid xl:grid-cols-3 gap-6">
        {/* Recent orders */}
        <Card className="xl:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
            <h3 className="font-semibold text-stone-900">Recent orders</h3>
            <button onClick={() => onNavigate("orders")} className="text-sm font-medium text-amber-700 hover:text-amber-800">View all →</button>
          </div>
          {stats.recentOrders.length === 0 ? (
            <p className="p-8 text-center text-stone-500">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-stone-50 text-stone-500 text-xs uppercase tracking-wide">
                  <tr>
                    <th className="text-left font-medium px-6 py-3">Order</th>
                    <th className="text-left font-medium px-6 py-3">Customer</th>
                    <th className="text-left font-medium px-6 py-3">Status</th>
                    <th className="text-right font-medium px-6 py-3">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {stats.recentOrders.map((o) => (
                    <tr key={o._id} onClick={() => onNavigate("orders")} className="hover:bg-stone-50 cursor-pointer">
                      <td className="px-6 py-3">
                        <p className="font-medium text-stone-900">{shortId(o._id)}</p>
                        <p className="text-xs text-stone-500">{shortDate(o.createdAt)}</p>
                      </td>
                      <td className="px-6 py-3 text-stone-700">{customerOf(o)?.name || o.shippingAddress.fullName}</td>
                      <td className="px-6 py-3"><OrderStatusBadge status={o.status} /></td>
                      <td className="px-6 py-3 text-right font-semibold text-stone-900">{formatPrice(o.totalPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Stock alerts */}
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200">
            <div>
              <h3 className="font-semibold text-stone-900">Stock alerts</h3>
              <p className="text-xs text-stone-500">
                {stats.products.outOfStock} out of stock · {stats.products.lowStock} low
              </p>
            </div>
            <button onClick={() => onNavigate("products")} className="text-sm font-medium text-amber-700 hover:text-amber-800">Manage →</button>
          </div>
          {stats.lowStockProducts.length === 0 ? (
            <p className="p-8 text-center text-stone-500 text-sm">✓ All products are well stocked</p>
          ) : (
            <ul className="divide-y divide-stone-100">
              {stats.lowStockProducts.map((p) => (
                <li key={p._id} className="flex items-center gap-3 px-6 py-3">
                  <img src={p.image || PLACEHOLDER_IMG} alt="" className="w-10 h-10 rounded-lg object-cover bg-stone-100" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-stone-800 truncate">{p.name}</p>
                    <p className="text-xs text-stone-500">{formatPrice(p.price)}</p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-1 rounded-full ${p.stock <= 0 ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>
                    {p.stock <= 0 ? "Out of stock" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

const TONES = {
  emerald: "bg-emerald-50 text-emerald-600",
  sky: "bg-sky-50 text-sky-600",
  amber: "bg-amber-50 text-amber-600",
  violet: "bg-violet-50 text-violet-600",
};

function Kpi({ icon, tone, label, value, sub, onClick, highlight }: {
  icon: IconName; tone: keyof typeof TONES; label: string; value: string | number; sub: string; onClick?: () => void; highlight?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={!onClick}
      className={`text-left bg-white rounded-xl border shadow-sm p-5 transition enabled:hover:shadow-md enabled:hover:-translate-y-0.5 ${highlight ? "border-amber-300" : "border-stone-200"}`}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-stone-500">{label}</p>
        <span className={`w-10 h-10 rounded-lg flex items-center justify-center ${TONES[tone]}`}>
          <Icon name={icon} />
        </span>
      </div>
      <p className="text-3xl font-bold text-stone-900 mt-2">{value}</p>
      <p className="text-xs text-stone-500 mt-1">{sub}</p>
    </button>
  );
}