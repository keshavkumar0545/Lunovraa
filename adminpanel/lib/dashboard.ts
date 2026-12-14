import { OrderStatus, PaymentStatus } from "./api";

// Types and helpers for the Dashboard Overview (GET /api/orders/dashboard)

export type RangePreset = "today" | "yesterday" | "7d" | "30d" | "month" | "year" | "custom";
export type Group = "hour" | "day" | "week" | "month" | "year";

export const RANGE_OPTIONS: { id: RangePreset; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "7d", label: "Last 7 Days" },
  { id: "30d", label: "Last 30 Days" },
  { id: "month", label: "This Month" },
  { id: "year", label: "This Year" },
  { id: "custom", label: "Custom Range" },
];

export const GROUP_OPTIONS: { id: Group; label: string }[] = [
  { id: "hour", label: "Hourly" },
  { id: "day", label: "Daily" },
  { id: "week", label: "Weekly" },
  { id: "month", label: "Monthly" },
  { id: "year", label: "Yearly" },
];

export type RangeQuery = { range: RangePreset; from?: string; to?: string };

type Change = number | null; // % vs previous period; null = nothing to compare with

export type DashboardData = {
  range: { preset: RangePreset; from: string; to: string; prevFrom: string; prevTo: string; group: Group };
  kpis: {
    revenue: { value: number; previous: number; change: Change };
    orders: { value: number; previous: number; change: Change };
    customers: { value: number; new: number; previousNew: number; change: Change };
    profit: { available: false; reason: string } | { available: true; value: number; change: Change };
    averageOrderValue: number;
  };
  series: { start: string; revenue: number; orders: number; customers: number; prevRevenue: number; prevOrders: number }[];
  orderStatus: { total: number; byStatus: Record<OrderStatus, number>; notTracked: string[] };
  inventory: {
    total: number;
    active: number;
    inactive: number;
    lowStock: number;
    outOfStock: number;
    lowStockLimit: number;
    critical: { _id: string; name: string; stock: number; isActive: boolean; image?: string }[];
  };
  payments: {
    successful: number;
    pending: number;
    failed: number;
    failedChange: Change;
    codOrders: number;
    refunds: { count: number; amount: number };
    onlineRevenue: number;
    codRevenue: number;
    methods: { method: string; count: number; amount: number }[];
    attempts: number;
  };
  topProducts: {
    _id: string | null;
    name: string;
    image: string | null;
    category: string | null;
    units: number;
    revenue: number;
    stock: number | null;
    isActive: boolean;
    share: number;
    unitsChange: Change;
  }[];
  recentOrders: {
    _id: string;
    createdAt: string;
    customer: string;
    email: string;
    items: { name: string; qty: number; image?: string }[];
    totalPrice: number;
    paymentStatus: PaymentStatus;
    paymentMethod: "COD" | "UPI";
    status: OrderStatus;
  }[];
  alerts: {
    newOrders24h: number;
    lowStock: number;
    outOfStock: number;
    pendingShipments: number;
    failedPayments: number;
    pendingRefunds: number;
    returnRequests: number | null;
  };
  generatedAt: string;
};

export const queryString = (q: RangeQuery, group?: Group | null) => {
  const p = new URLSearchParams({ range: q.range });
  if (q.range === "custom" && q.from && q.to) {
    p.set("from", q.from);
    p.set("to", q.to);
  }
  if (group) p.set("group", group);
  return p.toString();
};

const TZ = "Asia/Kolkata";

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

// ₹1.2K, ₹3.4L, ₹1.1Cr  (for chart axes and tight spaces)
export const inrShort = (n: number) => {
  const a = Math.abs(n);
  const fmt = (v: number, unit: string) => `₹${(Math.round(v * 10) / 10).toLocaleString("en-IN")}${unit}`;
  if (a >= 1e7) return fmt(n / 1e7, "Cr");
  if (a >= 1e5) return fmt(n / 1e5, "L");
  if (a >= 1e3) return fmt(n / 1e3, "K");
  return `₹${Math.round(n)}`;
};

export const num = (n: number) => n.toLocaleString("en-IN");

export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 1000) / 10 : 0);

export function bucketLabel(iso: string, group: Group, long = false) {
  const d = new Date(iso);
  const o: Intl.DateTimeFormatOptions = { timeZone: TZ };
  if (group === "hour") Object.assign(o, long ? { day: "numeric", month: "short", hour: "numeric" } : { hour: "numeric" });
  else if (group === "day") Object.assign(o, long ? { weekday: "short", day: "numeric", month: "short", year: "numeric" } : { day: "numeric", month: "short" });
  else if (group === "week") Object.assign(o, { day: "numeric", month: "short", ...(long ? { year: "numeric" } : {}) });
  else if (group === "month") Object.assign(o, { month: "short", year: long ? "numeric" : "2-digit" });
  else Object.assign(o, { year: "numeric" });
  const text = d.toLocaleString("en-IN", o);
  return group === "week" && long ? `Week of ${text}` : text;
}

export const dateLabel = (iso: string | number, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) =>
  new Date(iso).toLocaleString("en-IN", { timeZone: TZ, ...opts });

// "1 Dec – 14 Dec 2026" for the period shown on screen (the API's "to" is exclusive)
export function periodLabel(fromIso: string, toIso: string) {
  const from = new Date(fromIso).getTime();
  const to = new Date(toIso).getTime() - 1;
  const a = dateLabel(from, { day: "numeric", month: "short" });
  const b = dateLabel(to, { day: "numeric", month: "short", year: "numeric" });
  const sameDay = dateLabel(from) === dateLabel(to);
  return sameDay ? dateLabel(from, { weekday: "short", day: "numeric", month: "short", year: "numeric" }) : `${a} – ${b}`;
}

// Today's date in India as YYYY-MM-DD (for the custom range inputs)
export const todayISO = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });

// Which chart groupings make sense for this period
export function allowedGroups(fromIso: string, toIso: string): Group[] {
  const days = (new Date(toIso).getTime() - new Date(fromIso).getTime()) / 864e5;
  return GROUP_OPTIONS.map((g) => g.id).filter((g) => {
    if (g === "hour") return days <= 2;
    if (g === "day") return days > 1 && days <= 400;
    if (g === "week") return days > 7;
    if (g === "month") return days > 31;
    return days > 366;
  });
}

export const METHOD_LABELS: Record<string, string> = {
  upi: "UPI",
  card: "Card",
  netbanking: "Net Banking",
  wallet: "Wallet",
  emi: "EMI",
  paylater: "Pay Later",
  cod: "Cash on Delivery",
  online: "Online",
};