"use client";
import { FormEvent, ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Card, View } from "./AdminShell";
import Icon, { IconName } from "./Icon";
import { Doughnut, RevenueChart, Slice, Sparkline } from "./dashboard/Charts";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/StatusBadge";
import { adminApi, AdminUser, API_URL } from "@/lib/adminApi";
import { OrderStatus, PLACEHOLDER_IMG, shortId } from "@/lib/api";
import {
  allowedGroups, bucketLabel, DashboardData, dateLabel, Group, GROUP_OPTIONS, inr, inrShort, METHOD_LABELS, num, percent,
  periodLabel, queryString, RANGE_OPTIONS, RangeQuery, todayISO,
} from "@/lib/dashboard";

// Where a dashboard link should take the admin
export type NavTarget = { view: View; orderId?: string; orderStatus?: OrderStatus; stock?: "low" | "out" };

type Props = {
  user: AdminUser;
  onNavigate: (target: NavTarget) => void;
  onAddProduct: () => void;
  onLogout: () => void;
  refreshKey?: number;
};

const BUSINESS = { name: "LUNOVRA", tagline: "Elegant Display. Timeless Spaces.", shop: process.env.NEXT_PUBLIC_SHOP_URL || "https://www.lunovra.in" };

// Colours checked for colour-blind readers (neighbouring slices stay distinct)
const STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: "#F2A600",
  Confirmed: "#6366F1",
  Shipped: "#EE7FAC",
  "Out for Delivery": "#1757AC",
  Delivered: "#008A17",
  Cancelled: "#94A3B8",
};

const SESSION_RE = /please login|session expired|admin access only|user not found|not authorized/i;

export default function Dashboard({ user, onNavigate, onAddProduct, onLogout, refreshKey = 0 }: Props) {
  const [query, setQuery] = useState<RangeQuery>({ range: "30d" });
  const [group, setGroup] = useState<Group | null>(null); // null = let the server choose
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${queryString(query, group)}|${reloadKey}|${refreshKey}`;
  const [loadedKey, setLoadedKey] = useState(""); // which request the numbers on screen belong to
  const loading = loadedKey !== requestKey;
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");

  useEffect(() => {
    let cancelled = false;
    adminApi<DashboardData>(`/api/orders/dashboard?${requestKey.split("|")[0]}`)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Could not load the dashboard";
        if (SESSION_RE.test(message)) onLogout();
        else setError(message);
      })
      .finally(() => !cancelled && setLoadedKey(requestKey));
    return () => {
      cancelled = true;
    };
  }, [requestKey, onLogout]);

  const changeRange = (q: RangeQuery) => {
    setGroup(null);
    setQuery(q);
  };

  const exportReport = async () => {
    setExporting(true);
    setExportError("");
    try {
      const token = localStorage.getItem("admin_token");
      const res = await fetch(`${API_URL}/api/orders/dashboard/export?${queryString(query)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Could not download the report");
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      const from = data ? dateLabel(data.range.from, { year: "numeric", month: "2-digit", day: "2-digit" }).split("/").reverse().join("-") : todayISO();
      a.href = url;
      a.download = `lunovra-sales-report-${from}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Could not download the report";
      setExportError(/failed to fetch/i.test(message) ? "Cannot connect to server. Is the backend running?" : message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="min-w-0 space-y-6">
      <Header
        user={user}
        data={data}
        query={query}
        onRange={changeRange}
        onExport={exportReport}
        exporting={exporting}
        onNavigate={onNavigate}
        onLogout={onLogout}
        loading={loading && !!data}
      />

      {exportError && <Banner tone="error" onClose={() => setExportError("")}>{exportError}</Banner>}

      {error && !data ? (
        <ErrorState message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          {error && (
            <Banner tone="error" action={<button onClick={() => setReloadKey((k) => k + 1)} className="font-semibold underline">Retry</button>}>
              Couldn&apos;t refresh: {error}. Showing the last loaded numbers.
            </Banner>
          )}
          <div className={`min-w-0 space-y-6 transition-opacity ${loading ? "opacity-60" : ""}`} aria-busy={loading}>
            <KpiRow data={data} onNavigate={onNavigate} />
            <QuickActions onNavigate={onNavigate} onAddProduct={onAddProduct} onExport={exportReport} exporting={exporting} />

            <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-3">
              <RevenuePanel data={data} group={data.range.group} onGroup={setGroup} className="xl:col-span-2" />
              <StatusPanel data={data} onNavigate={onNavigate} />
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-3">
              <RecentOrders data={data} onNavigate={onNavigate} className="xl:col-span-2" />
              <AlertsPanel data={data} onNavigate={onNavigate} />
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-3">
              <TopProducts data={data} onNavigate={onNavigate} className="xl:col-span-2" />
              <InventoryPanel data={data} onNavigate={onNavigate} />
            </div>

            <PaymentsPanel data={data} onNavigate={onNavigate} />

            <p className="text-center text-xs text-slate-400">
              Updated {dateLabel(data.generatedAt, { hour: "numeric", minute: "2-digit" })} · All figures from your live database · Times in IST
            </p>
          </div>
        </>
      )}
    </div>
  );
}

/* =========================== Header =========================== */

function greeting() {
  const hour = Number(new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata", hour: "numeric", hour12: false }));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function Header({
  user, data, query, onRange, onExport, exporting, onNavigate, onLogout, loading,
}: {
  user: AdminUser;
  data: DashboardData | null;
  query: RangeQuery;
  onRange: (q: RangeQuery) => void;
  onExport: () => void;
  exporting: boolean;
  onNavigate: (t: NavTarget) => void;
  onLogout: () => void;
  loading: boolean;
}) {
  const firstName = user.name.split(" ")[0];
  const overview = data
    ? `${inr(data.kpis.revenue.value)} revenue from ${num(data.kpis.orders.value)} ${data.kpis.orders.value === 1 ? "order" : "orders"} · ${periodLabel(data.range.from, data.range.to)}`
    : "Loading your store's performance…";

  return (
    <div className="flex min-w-0 flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        <p className="text-sm text-slate-500">
          {new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900">
          {greeting()}, {firstName}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          <span className="font-medium text-slate-700">{BUSINESS.name}</span> · {overview}
        </p>
      </div>

      <div className="flex min-w-0 flex-wrap items-center gap-2">
        {loading && <span className="mr-1 h-4 w-4 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" aria-label="Updating" />}
        <RangePicker query={query} onChange={onRange} />
        <button onClick={onExport} disabled={exporting} className={btnOutline}>
          <Icon name="download" className="h-4 w-4" />
          <span>{exporting ? "Exporting…" : "Export"}</span>
        </button>
        <NotificationBell data={data} onNavigate={onNavigate} />
        <ProfileMenu user={user} onLogout={onLogout} />
      </div>
    </div>
  );
}

const btnOutline =
  "inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500";

// Small dropdown that closes on outside click or Escape
function Dropdown({
  button, children, align = "right", width = "w-72", open, setOpen,
}: {
  button: (toggle: () => void) => ReactNode;
  children: ReactNode;
  align?: "left" | "right";
  width?: string;
  open: boolean;
  setOpen: (v: boolean) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, setOpen]);
  return (
    <div ref={ref} className="relative">
      {button(() => setOpen(!open))}
      {open && (
        <div
          className={`absolute top-full z-40 mt-2 ${width} max-w-[calc(100vw-2rem)] rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg ${
            align === "right" ? "right-0" : "left-0"
          }`}
        >
          {children}
        </div>
      )}
    </div>
  );
}

function RangePicker({ query, onChange }: { query: RangeQuery; onChange: (q: RangeQuery) => void }) {
  const [open, setOpen] = useState(false);
  const [custom, setCustom] = useState(query.range === "custom");
  const [from, setFrom] = useState(query.from || "");
  const [to, setTo] = useState(query.to || todayISO());
  const [err, setErr] = useState("");
  const label = query.range === "custom" && query.from && query.to
    ? `${dateLabel(query.from + "T00:00:00+05:30", { day: "numeric", month: "short" })} – ${dateLabel(query.to + "T00:00:00+05:30", { day: "numeric", month: "short", year: "2-digit" })}`
    : RANGE_OPTIONS.find((r) => r.id === query.range)?.label;

  const apply = (e: FormEvent) => {
    e.preventDefault();
    if (!from || !to) return setErr("Choose both dates");
    if (from > to) return setErr("Start date must be before end date");
    if (to > todayISO()) return setErr("End date can't be in the future");
    setErr("");
    onChange({ range: "custom", from, to });
    setOpen(false);
  };

  return (
    <Dropdown
      open={open}
      setOpen={(v) => {
        setOpen(v);
        if (v) setCustom(query.range === "custom");
      }}
      align="left"
      width="w-64"
      button={(toggle) => (
        <button onClick={toggle} className={btnOutline} aria-haspopup="menu" aria-expanded={open}>
          <Icon name="calendar" className="h-4 w-4 text-slate-500" />
          <span className="max-w-40 truncate">{label}</span>
          <Icon name="chevronDown" className="h-4 w-4 text-slate-400" />
        </button>
      )}
    >
      <div role="menu">
        {RANGE_OPTIONS.map((r) => (
          <button
            key={r.id}
            role="menuitemradio"
            aria-checked={query.range === r.id}
            onClick={() => {
              if (r.id === "custom") return setCustom(true);
              onChange({ range: r.id });
              setOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ${
              query.range === r.id ? "bg-indigo-50 font-medium text-indigo-700" : "text-slate-700 hover:bg-slate-50"
            }`}
          >
            {r.label}
            {query.range === r.id && <Icon name="check" className="h-4 w-4" />}
          </button>
        ))}
      </div>
      {custom && (
        <form onSubmit={apply} className="mt-1 space-y-2 border-t border-slate-100 px-2 pb-1 pt-3">
          <label className="block text-xs font-medium text-slate-600">
            From
            <input type="date" value={from} max={to || todayISO()} onChange={(e) => setFrom(e.target.value)} className={dateInput} required />
          </label>
          <label className="block text-xs font-medium text-slate-600">
            To
            <input type="date" value={to} min={from} max={todayISO()} onChange={(e) => setTo(e.target.value)} className={dateInput} required />
          </label>
          {err && <p className="text-xs text-red-600">{err}</p>}
          <button className="h-9 w-full rounded-lg bg-indigo-600 text-sm font-semibold text-white hover:bg-indigo-700">Apply range</button>
        </form>
      )}
    </Dropdown>
  );
}
const dateInput = "mt-1 block h-9 w-full rounded-lg border border-slate-200 px-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-100";

type AlertItem = { key: string; icon: IconName; label: string; detail: string; count: number | null; tone: "error" | "warning" | "info" | "muted"; target?: NavTarget };

function buildAlerts(d: DashboardData): AlertItem[] {
  const a = d.alerts;
  return [
    { key: "new", icon: "cart", label: "New orders", detail: "Placed in the last 24 hours", count: a.newOrders24h, tone: "info", target: { view: "orders" } },
    { key: "ship", icon: "truck", label: "Pending shipments", detail: "Pending or confirmed, not shipped yet", count: a.pendingShipments, tone: "warning", target: { view: "orders", orderStatus: "Confirmed" } },
    { key: "out", icon: "xCircle", label: "Out of stock", detail: "Customers can't buy these", count: a.outOfStock, tone: "error", target: { view: "products", stock: "out" } },
    { key: "low", icon: "alert", label: "Low stock", detail: `${d.inventory.lowStockLimit} or fewer left`, count: a.lowStock, tone: "warning", target: { view: "products", stock: "low" } },
    { key: "failed", icon: "card", label: "Failed payments", detail: "In the selected period", count: a.failedPayments, tone: "error" },
    { key: "refund", icon: "undo", label: "Pending refunds", detail: "Cancelled but still marked paid", count: a.pendingRefunds, tone: "error", target: { view: "orders", orderStatus: "Cancelled" } },
    { key: "return", icon: "undo", label: "Cancel / return requests", detail: "Waiting for your approval", count: a.returnRequests, tone: "warning", target: { view: "requests" } },
  ];
}

const TONE: Record<AlertItem["tone"], string> = {
  error: "bg-red-50 text-red-600",
  warning: "bg-amber-50 text-amber-600",
  info: "bg-indigo-50 text-indigo-600",
  muted: "bg-slate-100 text-slate-400",
};

function NotificationBell({ data, onNavigate }: { data: DashboardData | null; onNavigate: (t: NavTarget) => void }) {
  const [open, setOpen] = useState(false);
  const alerts = data ? buildAlerts(data).filter((a) => a.count) : [];
  const urgent = alerts.filter((a) => a.tone === "error" || a.tone === "warning").length;
  return (
    <Dropdown
      open={open}
      setOpen={setOpen}
      width="w-80"
      button={(toggle) => (
        <button onClick={toggle} className={`${btnOutline} relative w-10 justify-center px-0`} aria-label={`Notifications${urgent ? `, ${urgent} need attention` : ""}`}>
          <Icon name="bell" className="h-5 w-5" />
          {urgent > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1 text-[11px] font-semibold text-white ring-2 ring-white">
              {urgent}
            </span>
          )}
        </button>
      )}
    >
      <p className="px-3 pb-2 pt-1.5 text-sm font-semibold text-slate-900">Notifications</p>
      {alerts.length === 0 ? (
        <p className="px-3 pb-3 text-sm text-slate-500">You&apos;re all caught up.</p>
      ) : (
        <ul className="max-h-80 overflow-y-auto">
          {alerts.map((a) => (
            <li key={a.key}>
              <button
                disabled={!a.target}
                onClick={() => {
                  if (!a.target) return;
                  setOpen(false);
                  onNavigate(a.target);
                }}
                className="flex w-full items-start gap-3 rounded-lg px-3 py-2 text-left enabled:hover:bg-slate-50"
              >
                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${TONE[a.tone]}`}>
                  <Icon name={a.icon} className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-slate-800">
                    {a.count} {a.label.toLowerCase()}
                  </span>
                  <span className="block text-xs text-slate-500">{a.detail}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dropdown>
  );
}

function ProfileMenu({ user, onLogout }: { user: AdminUser; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Dropdown
      open={open}
      setOpen={setOpen}
      width="w-64"
      button={(toggle) => (
        <button onClick={toggle} className={`${btnOutline} gap-2 pl-1.5 pr-2.5`} aria-haspopup="menu" aria-expanded={open}>
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600 text-sm font-semibold text-white">{user.name.charAt(0).toUpperCase()}</span>
          <span className="hidden max-w-28 truncate sm:inline">{user.name.split(" ")[0]}</span>
          <Icon name="chevronDown" className="h-4 w-4 text-slate-400" />
        </button>
      )}
    >
      <div className="border-b border-slate-100 px-3 pb-3 pt-2">
        <p className="truncate text-sm font-semibold text-slate-900">{user.name}</p>
        <p className="truncate text-xs text-slate-500">{user.email}</p>
        <span className="mt-2 inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-700">Administrator</span>
      </div>
      <a href={BUSINESS.shop} target="_blank" rel="noreferrer" className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-50">
        <Icon name="external" className="h-4 w-4 text-slate-400" /> View store
      </a>
      <button onClick={onLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">
        <Icon name="logout" className="h-4 w-4" /> Log out
      </button>
    </Dropdown>
  );
}

/* =========================== KPI cards =========================== */

function ChangeBadge({ change, inverse = false }: { change: number | null; inverse?: boolean }) {
  if (change === null) return <span className="rounded-md bg-indigo-50 px-1.5 py-0.5 text-xs font-medium text-indigo-700">New</span>;
  if (change === 0) return <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">No change</span>;
  const up = change > 0;
  const good = inverse ? !up : up;
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ${good ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
      <Icon name={up ? "trendUp" : "trendDown"} className="h-3.5 w-3.5" />
      {up ? "+" : ""}
      {Math.abs(change) >= 1000 ? `${Math.round(change / 10) / 100}k` : change}%
    </span>
  );
}

function KpiRow({ data, onNavigate }: { data: DashboardData; onNavigate: (t: NavTarget) => void }) {
  const k = data.kpis;
  const s = data.series;
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Kpi
        icon="rupee"
        label="Total Revenue"
        value={inr(k.revenue.value)}
        change={<ChangeBadge change={k.revenue.change} />}
        note={`vs ${inr(k.revenue.previous)} previous period`}
        spark={<Sparkline values={s.map((p) => p.revenue)} label="Revenue trend" />}
        onClick={() => onNavigate({ view: "orders" })}
      />
      <Kpi
        icon="orders"
        label="Total Orders"
        value={num(k.orders.value)}
        change={<ChangeBadge change={k.orders.change} />}
        note={`vs ${num(k.orders.previous)} previous period`}
        spark={<Sparkline values={s.map((p) => p.orders)} label="Orders trend" />}
        onClick={() => onNavigate({ view: "orders" })}
      />
      <Kpi
        icon="customers"
        label="Total Customers"
        value={num(k.customers.value)}
        change={<ChangeBadge change={k.customers.change} />}
        note={`${num(k.customers.new)} new signups · ${num(k.customers.previousNew)} before`}
        spark={<Sparkline values={s.map((p) => p.customers)} label="New customer signups trend" />}
        onClick={() => onNavigate({ view: "customers" })}
      />
      {k.profit.available ? (
        <Kpi icon="profit" label="Net Profit" value={inr(k.profit.value)} change={<ChangeBadge change={k.profit.change} />} note="After product cost" />
      ) : (
        <Kpi
          icon="profit"
          label="Net Profit"
          value={<span className="text-slate-400">Unavailable</span>}
          change={<span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">No cost data</span>}
          note={k.profit.reason}
          spark={
            <p className="flex h-9 items-center gap-1.5 text-xs text-slate-500">
              <Icon name="info" className="h-4 w-4 shrink-0 text-slate-400" />
              Avg. order value {inr(k.averageOrderValue)}
            </p>
          }
        />
      )}
    </div>
  );
}

function Kpi({
  icon, label, value, change, note, spark, onClick,
}: {
  icon: IconName;
  label: string;
  value: ReactNode;
  change: ReactNode;
  note: string;
  spark?: ReactNode;
  onClick?: () => void;
}) {
  const body = (
    <>
      <div className="flex items-center justify-between gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <Icon name={icon} className="h-5 w-5" />
        </span>
        {change}
      </div>
      <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
      <p className="mt-1 truncate text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">{value}</p>
      <p className="mt-1 truncate text-xs text-slate-500">{note}</p>
      <div className="mt-3">{spark}</div>
    </>
  );
  const cls = "min-w-0 rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm";
  return onClick ? (
    <button onClick={onClick} className={`${cls} transition hover:border-indigo-200 hover:shadow-md focus-visible:outline-2 focus-visible:outline-indigo-500`}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* =========================== Revenue chart =========================== */

function RevenuePanel({ data, group, onGroup, className = "" }: { data: DashboardData; group: Group; onGroup: (g: Group) => void; className?: string }) {
  const allowed = allowedGroups(data.range.from, data.range.to);
  const points = useMemo(
    () =>
      data.series.map((p) => ({
        label: bucketLabel(p.start, group),
        longLabel: bucketLabel(p.start, group, true),
        current: p.revenue,
        previous: p.prevRevenue,
      })),
    [data.series, group]
  );
  const prevTotal = data.series.reduce((s, p) => s + p.prevRevenue, 0);
  const empty = data.kpis.revenue.value === 0 && prevTotal === 0;

  return (
    <Card className={`min-w-0 p-5 sm:p-6 ${className}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-semibold text-slate-900">Revenue</h3>
          <p className="text-sm text-slate-500">Paid orders · {periodLabel(data.range.from, data.range.to)}</p>
        </div>
        <div className="flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1" role="tablist" aria-label="Chart grouping">
          {GROUP_OPTIONS.filter((g) => allowed.includes(g.id) || g.id === group).map((g) => (
            <button
              key={g.id}
              role="tab"
              aria-selected={g.id === group}
              onClick={() => onGroup(g.id)}
              className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium ${g.id === group ? "bg-white text-indigo-700 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
        <Legend swatch={<span className="h-0.5 w-4 rounded bg-indigo-500" />} label="This period" value={inr(data.kpis.revenue.value)} strong />
        <Legend swatch={<span className="w-4 border-t-2 border-dashed border-slate-400" />} label={`Previous · ${periodLabel(data.range.prevFrom, data.range.prevTo)}`} value={inr(prevTotal)} />
      </div>

      <div className="mt-4">
        {empty ? (
          <EmptyState icon="rupee" title="No sales in this period" text="Revenue from paid orders will appear here." />
        ) : (
          <RevenueChart points={points} format={inr} formatAxis={inrShort} />
        )}
      </div>
    </Card>
  );
}

function Legend({ swatch, label, value, strong = false }: { swatch: ReactNode; label: string; value: string; strong?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-2 text-xs text-slate-500">
        {swatch}
        <span className="truncate">{label}</span>
      </p>
      <p className={`mt-0.5 tabular-nums ${strong ? "text-xl font-semibold text-slate-900" : "text-base font-medium text-slate-600"}`}>{value}</p>
    </div>
  );
}

/* =========================== Order status =========================== */

function StatusPanel({ data, onNavigate }: { data: DashboardData; onNavigate: (t: NavTarget) => void }) {
  const slices: Slice[] = (Object.keys(STATUS_COLORS) as OrderStatus[]).map((s) => ({ label: s, value: data.orderStatus.byStatus[s] || 0, color: STATUS_COLORS[s] }));
  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <PanelTitle title="Order Status" subtitle="In this period" link="View orders" onLink={() => onNavigate({ view: "orders" })} />
      <div className="mt-5">
        {data.orderStatus.total === 0 ? (
          <EmptyState icon="orders" title="No orders yet" text="Orders placed in this period will show here." />
        ) : (
          <Doughnut slices={slices} total={data.orderStatus.total} centerLabel="Total orders" />
        )}
      </div>
      <p className="mt-4 flex items-start gap-1.5 text-xs text-slate-500">
        <Icon name="info" className="mt-px h-3.5 w-3.5 shrink-0 text-slate-400" />
        &ldquo;Processing&rdquo; and &ldquo;Returned&rdquo; aren&apos;t order steps in this store yet.
      </p>
    </Card>
  );
}

/* =========================== Recent orders =========================== */

function RecentOrders({ data, onNavigate, className = "" }: { data: DashboardData; onNavigate: (t: NavTarget) => void; className?: string }) {
  const orders = data.recentOrders;
  const itemsText = (o: DashboardData["recentOrders"][number]) => {
    const first = o.items[0];
    if (!first) return "—";
    const more = o.items.length - 1;
    return `${first.name}${first.qty > 1 ? ` ×${first.qty}` : ""}${more > 0 ? ` +${more} more` : ""}`;
  };
  const when = (iso: string) => dateLabel(iso, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  return (
    <Card className={`min-w-0 overflow-hidden ${className}`}>
      <div className="p-5 pb-4 sm:p-6 sm:pb-4">
        <PanelTitle title="Recent Orders" subtitle="Latest orders in this period" link="View all orders" onLink={() => onNavigate({ view: "orders" })} />
      </div>
      {orders.length === 0 ? (
        <div className="px-5 pb-6">
          <EmptyState icon="cart" title="No orders in this period" text="Try a longer date range." />
        </div>
      ) : (
        <>
          {/* Table on larger screens */}
          <div className="hidden md:block">
            <table className="w-full table-fixed text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50 text-left text-xs font-medium uppercase tracking-wide text-slate-500">
                  <th className="w-[13%] py-2.5 pl-6 pr-3 font-medium">Order</th>
                  <th className="w-[29%] px-3 py-2.5 font-medium">Customer &amp; items</th>
                  <th className="w-[13%] px-3 py-2.5 font-medium">Date</th>
                  <th className="w-[11%] px-3 py-2.5 text-right font-medium">Total</th>
                  <th className="w-[22%] px-3 py-2.5 font-medium">Status</th>
                  <th className="w-[12%] py-2.5 pl-3 pr-6"><span className="sr-only">Action</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => (
                  <tr key={o._id} className="hover:bg-slate-50/60">
                    <td className="py-3 pl-6 pr-3 font-mono text-xs font-medium text-slate-700">{shortId(o._id)}</td>
                    <td className="px-3 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={o.items[0]?.image || PLACEHOLDER_IMG} alt="" className="h-9 w-9 shrink-0 rounded-lg bg-slate-100 object-cover" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-900">{o.customer}</p>
                          <p className="truncate text-xs text-slate-500">{itemsText(o)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-slate-600">{when(o.createdAt)}</td>
                    <td className="px-3 py-3 text-right font-semibold text-slate-900 tabular-nums">{inr(o.totalPrice)}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <PaymentStatusBadge status={o.paymentStatus} />
                        <OrderStatusBadge status={o.status} />
                      </div>
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right">
                      <button onClick={() => onNavigate({ view: "orders", orderId: o._id })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-indigo-600 hover:bg-indigo-50">
                        <Icon name="eye" className="h-4 w-4" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Cards on phones */}
          <ul className="divide-y divide-slate-100 border-t border-slate-100 md:hidden">
            {orders.map((o) => (
              <li key={o._id}>
                <button onClick={() => onNavigate({ view: "orders", orderId: o._id })} className="flex w-full min-w-0 gap-3 px-5 py-3.5 text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o.items[0]?.image || PLACEHOLDER_IMG} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-slate-100 object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-slate-900">{o.customer}</p>
                      <p className="shrink-0 text-sm font-semibold text-slate-900 tabular-nums">{inr(o.totalPrice)}</p>
                    </div>
                    <p className="truncate text-xs text-slate-500">
                      {shortId(o._id)} · {itemsText(o)}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <PaymentStatusBadge status={o.paymentStatus} />
                      <OrderStatusBadge status={o.status} />
                      <span className="text-xs text-slate-400">{when(o.createdAt)}</span>
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

/* =========================== Alerts & quick actions =========================== */

function AlertsPanel({ data, onNavigate }: { data: DashboardData; onNavigate: (t: NavTarget) => void }) {
  const alerts = buildAlerts(data);
  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <PanelTitle title="Alerts" subtitle="Things that need your attention" />
      <ul className="mt-3 -mx-2">
        {alerts.map((a) => {
          const active = a.count !== null && a.count > 0;
          const content = (
            <>
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${active ? TONE[a.tone] : TONE.muted}`}>
                <Icon name={a.icon} className="h-4 w-4" />
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block truncate text-sm font-medium ${active ? "text-slate-800" : "text-slate-500"}`}>{a.label}</span>
                <span className="block truncate text-xs text-slate-400">{a.detail}</span>
              </span>
              <span className={`shrink-0 text-sm font-semibold tabular-nums ${active ? "text-slate-900" : "text-slate-400"}`}>{a.count === null ? "—" : num(a.count)}</span>
              {a.target && <Icon name="arrow" className="h-4 w-4 shrink-0 text-slate-300" />}
            </>
          );
          return (
            <li key={a.key}>
              {a.target ? (
                <button onClick={() => onNavigate(a.target!)} className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-slate-50">
                  {content}
                </button>
              ) : (
                <div className="flex items-center gap-3 px-2 py-2">{content}</div>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function QuickActions({
  onNavigate, onAddProduct, onExport, exporting,
}: {
  onNavigate: (t: NavTarget) => void;
  onAddProduct: () => void;
  onExport: () => void;
  exporting: boolean;
}) {
  const actions: { icon: IconName; label: string; onClick?: () => void; note?: string }[] = [
    { icon: "plus", label: "Add Product", onClick: onAddProduct },
    { icon: "orders", label: "Manage Orders", onClick: () => onNavigate({ view: "orders" }) },
    { icon: "products", label: "Update Inventory", onClick: () => onNavigate({ view: "products" }) },
    { icon: "tag", label: "Create Discount", note: "Soon" },
    { icon: "download", label: exporting ? "Preparing report…" : "Download Sales Report", onClick: onExport },
  ];
  return (
    <div className="min-w-0" aria-label="Quick actions">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {actions.map((a) => (
          <button
            key={a.label}
            onClick={a.onClick}
            disabled={!a.onClick || (a.icon === "download" && exporting)}
            title={a.note}
            className="flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left shadow-sm text-sm font-medium text-slate-700 transition enabled:hover:border-indigo-200 enabled:hover:bg-indigo-50/50 enabled:hover:text-indigo-700 disabled:cursor-not-allowed disabled:text-slate-400"
          >
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${a.onClick ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-400"}`}>
              <Icon name={a.icon} className="h-4 w-4" />
            </span>
            <span className="min-w-0 flex-1 truncate">{a.label}</span>
            {a.note && <span className="shrink-0 rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-500">{a.note}</span>}
          </button>
        ))}
      </div>
    </div>
  );
}

/* =========================== Top products =========================== */

function TopProducts({ data, onNavigate, className = "" }: { data: DashboardData; onNavigate: (t: NavTarget) => void; className?: string }) {
  const list = data.topProducts;
  const best = Math.max(1, ...list.map((p) => p.revenue));
  const stockBadge = (p: DashboardData["topProducts"][number]) => {
    if (p.stock === null) return <span className="text-xs text-slate-400">Deleted</span>;
    if (p.stock <= 0) return <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-xs font-medium text-red-700">Out of stock</span>;
    if (p.stock <= data.inventory.lowStockLimit) return <span className="rounded-md bg-amber-50 px-1.5 py-0.5 text-xs font-medium text-amber-700">{p.stock} left</span>;
    return <span className="text-sm text-slate-700 tabular-nums">{num(p.stock)}</span>;
  };

  return (
    <Card className={`min-w-0 p-5 sm:p-6 ${className}`}>
      <PanelTitle title="Top-Selling Products" subtitle="By revenue from paid orders in this period" link="View all products" onLink={() => onNavigate({ view: "products" })} />
      {list.length === 0 ? (
        <div className="mt-4">
          <EmptyState icon="products" title="No sales yet" text="Your best sellers will appear here once orders are paid." />
        </div>
      ) : (
        <>
        <div className="mt-4 hidden border-b border-slate-100 pb-2 text-xs font-medium uppercase tracking-wide text-slate-500 sm:flex sm:gap-4">
          <span className="flex-1 pl-7">Product</span>
          <span className="grid w-[25rem] shrink-0 grid-cols-4 gap-3">
            <span>Units</span>
            <span>Revenue</span>
            <span>Stock</span>
            <span>Performance</span>
          </span>
        </div>
        <ul className="divide-y divide-slate-100 sm:mt-0 mt-2">
          {list.map((p, i) => (
            <li key={p._id || p.name} className="flex min-w-0 flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:gap-4">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span className="w-4 shrink-0 text-center text-xs font-semibold text-slate-400">{i + 1}</span>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image || PLACEHOLDER_IMG} alt="" className="h-11 w-11 shrink-0 rounded-lg bg-slate-100 object-cover" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">{p.name}</p>
                  <p className="truncate text-xs text-slate-500">{p.category || "Uncategorised"}</p>
                </div>
              </div>
              <div className="grid grid-cols-4 items-center gap-3 pl-7 text-sm sm:w-[25rem] sm:shrink-0 sm:pl-0">
                <div>
                  <p className="text-[11px] text-slate-400 sm:hidden">Units</p>
                  <p className="font-medium text-slate-900 tabular-nums">{num(p.units)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 sm:hidden">Revenue</p>
                  <p className="font-semibold text-slate-900 tabular-nums">{inrShort(p.revenue)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400 sm:hidden">Stock</p>
                  {stockBadge(p)}
                </div>
                <div className="min-w-0" title={`${p.share}% of all product sales in this period`}>
                  <p className="text-[11px] text-slate-400 sm:hidden">Performance</p>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.round((p.revenue / best) * 100)}%` }} />
                    </div>
                    <span className="w-9 text-right text-xs text-slate-600 tabular-nums">{Math.round(p.share)}%</span>
                  </div>
                </div>
              </div>
            </li>
          ))}
        </ul>
        </>
      )}
    </Card>
  );
}

/* =========================== Inventory =========================== */

function InventoryPanel({ data, onNavigate }: { data: DashboardData; onNavigate: (t: NavTarget) => void }) {
  const inv = data.inventory;
  const healthy = Math.max(0, inv.total - inv.lowStock - inv.outOfStock);
  const tiles: { label: string; value: number; tone?: string; target?: NavTarget }[] = [
    { label: "Total products", value: inv.total, target: { view: "products" } },
    { label: "Active", value: inv.active },
    { label: "Inactive (hidden)", value: inv.inactive },
    { label: "Low stock", value: inv.lowStock, tone: inv.lowStock ? "text-amber-600" : undefined, target: { view: "products", stock: "low" } },
    { label: "Out of stock", value: inv.outOfStock, tone: inv.outOfStock ? "text-red-600" : undefined, target: { view: "products", stock: "out" } },
  ];
  const bar = [
    { value: healthy, cls: "bg-green-600", label: "In stock" },
    { value: inv.lowStock, cls: "bg-amber-500", label: "Low" },
    { value: inv.outOfStock, cls: "bg-red-500", label: "Out" },
  ];

  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <PanelTitle title="Inventory" subtitle="Live stock levels" link="Go to inventory" onLink={() => onNavigate({ view: "products" })} />
      {inv.total === 0 ? (
        <div className="mt-4">
          <EmptyState icon="products" title="No products yet" text="Add your first product to start tracking stock." />
        </div>
      ) : (
        <>
          <div className="mt-4 flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={`${healthy} in stock, ${inv.lowStock} low, ${inv.outOfStock} out of stock`}>
            {bar.map((b) => (b.value ? <div key={b.label} className={b.cls} style={{ width: `${percent(b.value, inv.total)}%` }} /> : null))}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            {bar.map((b) => (
              <span key={b.label} className="flex items-center gap-1.5">
                <span className={`h-2 w-2 rounded-full ${b.cls}`} /> {b.label} {b.value}
              </span>
            ))}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-2">
            {tiles.map((t, i) => {
              const inner = (
                <>
                  <p className="truncate text-xs text-slate-500">{t.label}</p>
                  <p className={`mt-0.5 text-lg font-semibold tabular-nums ${t.tone || "text-slate-900"}`}>{num(t.value)}</p>
                </>
              );
              const cls = `min-w-0 rounded-xl bg-slate-50 px-3 py-2.5 text-left ${i === 0 ? "col-span-2" : ""}`;
              return t.target ? (
                <button key={t.label} onClick={() => onNavigate(t.target!)} className={`${cls} hover:bg-indigo-50/60`}>
                  {inner}
                </button>
              ) : (
                <div key={t.label} className={cls}>
                  {inner}
                </div>
              );
            })}
          </div>

          <p className="mt-5 text-xs font-semibold uppercase tracking-wide text-slate-500">Critical stock</p>
          {inv.critical.length === 0 ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-green-700">
              <Icon name="check" className="h-4 w-4" /> All products are well stocked
            </p>
          ) : (
            <ul className="mt-2 space-y-1">
              {inv.critical.slice(0, 5).map((p) => (
                <li key={p._id} className="flex min-w-0 items-center gap-3 py-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image || PLACEHOLDER_IMG} alt="" className="h-8 w-8 shrink-0 rounded-lg bg-slate-100 object-cover" />
                  <p className="min-w-0 flex-1 truncate text-sm text-slate-700">
                    {p.name}
                    {!p.isActive && <span className="ml-1 text-xs text-slate-400">(hidden)</span>}
                  </p>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium ${
                      p.stock <= 0 ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    <Icon name={p.stock <= 0 ? "xCircle" : "alert"} className="h-3 w-3" />
                    {p.stock <= 0 ? "Out" : `${p.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Card>
  );
}

/* =========================== Payments =========================== */

function PaymentsPanel({ data, onNavigate }: { data: DashboardData; onNavigate: (t: NavTarget) => void }) {
  const p = data.payments;
  const paidRevenue = p.onlineRevenue + p.codRevenue;
  const successRate = percent(p.successful, p.attempts);
  const tiles: { icon: IconName; label: string; value: string; tone: string; sub?: string }[] = [
    { icon: "check", label: "Successful", value: num(p.successful), tone: "bg-green-50 text-green-600" },
    { icon: "clock", label: "Pending", value: num(p.pending), tone: "bg-amber-50 text-amber-600" },
    { icon: "xCircle", label: "Failed", value: num(p.failed), tone: "bg-red-50 text-red-600" },
    { icon: "cash", label: "COD orders", value: num(p.codOrders), tone: "bg-slate-100 text-slate-600" },
    { icon: "undo", label: "Refunds", value: num(p.refunds.count), tone: "bg-slate-100 text-slate-600", sub: inr(p.refunds.amount) },
  ];

  return (
    <Card className="min-w-0 p-5 sm:p-6">
      <PanelTitle title="Payments" subtitle={`Razorpay and COD · ${periodLabel(data.range.from, data.range.to)}`} link="View orders" onLink={() => onNavigate({ view: "orders" })} />

      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {tiles.map((t) => (
          <div key={t.label} className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/60 p-3.5">
            <div className="flex items-center gap-2">
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${t.tone}`}>
                <Icon name={t.icon} className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-medium text-slate-500">{t.label}</span>
            </div>
            <p className="mt-2 text-xl font-semibold text-slate-900 tabular-nums">{t.value}</p>
            {t.sub && <p className="text-xs text-slate-500 tabular-nums">{t.sub}</p>}
          </div>
        ))}
      </div>

      <div className="mt-6 grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">Payment methods</p>
          <p className="text-xs text-slate-500">Share of paid revenue</p>
          {p.methods.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No paid orders in this period.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {p.methods.map((m) => (
                <li key={m.method} className="min-w-0">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate text-slate-700">{METHOD_LABELS[m.method] || m.method}</span>
                    <span className="shrink-0 text-slate-500 tabular-nums">
                      <span className="font-medium text-slate-900">{inr(m.amount)}</span> · {m.count} · {percent(m.amount, paidRevenue)}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                    <div className="h-full rounded-full bg-indigo-500" style={{ width: `${percent(m.amount, paidRevenue)}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">Transaction summary</p>
          <p className="text-xs text-slate-500">For the selected period</p>
          <dl className="mt-3 divide-y divide-slate-100 rounded-xl border border-slate-100 text-sm">
            {[
              ["Online revenue (Razorpay)", inr(p.onlineRevenue)],
              ["COD revenue collected", inr(p.codRevenue)],
              ["Refunded amount", inr(p.refunds.amount)],
              ["Average order value", inr(data.kpis.averageOrderValue)],
              ["Payment success rate", p.attempts ? `${successRate}%` : "—"],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 px-4 py-2.5">
                <dt className="truncate text-slate-500">{k}</dt>
                <dd className="shrink-0 font-semibold text-slate-900 tabular-nums">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-slate-400">Failed attempts are kept for 2 days unless saved, so older failures may not be counted.</p>
        </div>
      </div>
    </Card>
  );
}

/* =========================== Shared bits =========================== */

function PanelTitle({ title, subtitle, link, onLink }: { title: string; subtitle?: string; link?: string; onLink?: () => void }) {
  return (
    <div className="flex min-w-0 items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="font-semibold text-slate-900">{title}</h3>
        {subtitle && <p className="truncate text-sm text-slate-500">{subtitle}</p>}
      </div>
      {link && onLink && (
        <button onClick={onLink} className="inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-indigo-600 hover:bg-indigo-50">
          {link}
          <Icon name="arrow" className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

function EmptyState({ icon, title, text }: { icon: IconName; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 py-10 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
        <Icon name={icon} className="h-5 w-5" />
      </span>
      <p className="mt-3 text-sm font-medium text-slate-700">{title}</p>
      <p className="mt-1 text-xs text-slate-500">{text}</p>
    </div>
  );
}

function Banner({ tone, children, action, onClose }: { tone: "error"; children: ReactNode; action?: ReactNode; onClose?: () => void }) {
  return (
    <div className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${tone === "error" ? "border-red-200 bg-red-50 text-red-700" : ""}`} role="alert">
      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
      <p className="min-w-0 flex-1">{children}</p>
      {action}
      {onClose && (
        <button onClick={onClose} aria-label="Dismiss" className="shrink-0">
          <Icon name="close" className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <Card className="flex flex-col items-center px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-500">
        <Icon name="alert" className="h-6 w-6" />
      </span>
      <p className="mt-4 font-semibold text-slate-900">Couldn&apos;t load the dashboard</p>
      <p className="mt-1 max-w-md text-sm text-slate-500">{message}</p>
      <button onClick={onRetry} className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-semibold text-white hover:bg-indigo-700">
        <Icon name="refresh" className="h-4 w-4" /> Try again
      </button>
    </Card>
  );
}

function Skel({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-200/70 ${className}`} />;
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading dashboard">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Card key={i} className="p-5">
            <div className="flex justify-between">
              <Skel className="h-10 w-10 rounded-xl" />
              <Skel className="h-5 w-14" />
            </div>
            <Skel className="mt-4 h-4 w-24" />
            <Skel className="mt-2 h-7 w-32" />
            <Skel className="mt-2 h-3 w-40" />
            <Skel className="mt-4 h-9 w-full" />
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="p-6 xl:col-span-2">
          <Skel className="h-5 w-32" />
          <Skel className="mt-2 h-4 w-48" />
          <Skel className="mt-6 h-64 w-full" />
        </Card>
        <Card className="p-6">
          <Skel className="h-5 w-32" />
          <div className="mt-6 flex items-center gap-6">
            <Skel className="h-40 w-40 rounded-full" />
            <div className="flex-1 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skel key={i} className="h-4 w-full" />
              ))}
            </div>
          </div>
        </Card>
      </div>
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="p-6 xl:col-span-2">
          <Skel className="h-5 w-36" />
          {Array.from({ length: 5 }).map((_, i) => (
            <Skel key={i} className="mt-4 h-10 w-full" />
          ))}
        </Card>
        <Card className="p-6">
          <Skel className="h-5 w-24" />
          {Array.from({ length: 5 }).map((_, i) => (
            <Skel key={i} className="mt-4 h-8 w-full" />
          ))}
        </Card>
      </div>
    </div>
  );
}
