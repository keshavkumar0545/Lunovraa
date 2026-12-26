import Checkout from "../models/Checkout.js";
import Order, { ORDER_STATUSES } from "../models/Order.js";
import Product from "../models/Product.js";
import User from "../models/User.js";

// Admin "Dashboard Overview" numbers. Everything is calculated from real records.
// All dates are in India time (UTC+5:30, no daylight saving).

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;
const IST = 5.5 * HOUR;
const LOW_STOCK = 5; // same rule as the Products page "Low stock" filter (1–5 left)
const PRESETS = ["today", "yesterday", "7d", "30d", "month", "year", "custom"];
const GROUPS = ["hour", "day", "week", "month", "year"];

// ---------- dates ----------
const istParts = (t) => {
  const d = new Date(t + IST);
  return { y: d.getUTCFullYear(), m: d.getUTCMonth(), day: d.getUTCDate() };
};
const istMidnight = (t) => Math.floor((t + IST) / DAY) * DAY - IST;
const istDate = (y, m, d = 1) => Date.UTC(y, m, d) - IST; // midnight in India of that date
const parseDay = (s) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ""));
  if (!m) return null;
  const t = istDate(+m[1], +m[2] - 1, +m[3]);
  return Number.isNaN(t) ? null : t;
};

// Returns { preset, start, end, prevStart, prevEnd } as ms timestamps (end is exclusive)
export function resolveRange(query, now = Date.now()) {
  const preset = PRESETS.includes(query.range) ? query.range : "30d";
  const today = istMidnight(now);
  const { y, m } = istParts(now);
  let start, end, prevStart;

  switch (preset) {
    case "today":
      [start, end, prevStart] = [today, now, today - DAY];
      break;
    case "yesterday":
      [start, end, prevStart] = [today - DAY, today, today - 2 * DAY];
      break;
    case "7d":
      [start, end, prevStart] = [today - 6 * DAY, now, today - 13 * DAY];
      break;
    case "month":
      [start, end, prevStart] = [istDate(y, m), now, istDate(y, m - 1)];
      break;
    case "year":
      [start, end, prevStart] = [istDate(y, 0), now, istDate(y - 1, 0)];
      break;
    case "custom": {
      const from = parseDay(query.from);
      const to = parseDay(query.to);
      if (from === null || to === null || to < from) return { error: "Please choose a valid start and end date" };
      if (to - from > 3 * 366 * DAY) return { error: "Please choose a range of 3 years or less" };
      start = from;
      end = Math.min(to + DAY, Math.max(now, from + 1));
      prevStart = start - (to + DAY - from);
      break;
    }
    default: // 30d
      [start, end, prevStart] = [today - 29 * DAY, now, today - 59 * DAY];
  }
  // The previous period covers the same length of time, so "today so far" is compared with "yesterday until the same time"
  const prevEnd = Math.min(start, prevStart + (end - start));
  return { preset, start, end, prevStart, prevEnd };
}

// ---------- chart buckets ----------
const keyOf = (group, t) => {
  const s = t + IST;
  if (group === "hour") return Math.floor(s / HOUR);
  if (group === "day") return Math.floor(s / DAY);
  if (group === "week") return Math.floor((Math.floor(s / DAY) + 3) / 7); // weeks start on Monday
  const { y, m } = istParts(t);
  return group === "month" ? y * 12 + m : y;
};
const startOfKey = (group, k) => {
  if (group === "hour") return k * HOUR - IST;
  if (group === "day") return k * DAY - IST;
  if (group === "week") return (k * 7 - 3) * DAY - IST;
  if (group === "month") return istDate(Math.floor(k / 12), k % 12);
  return istDate(k, 0);
};

function pickGroup(requested, start, end) {
  const days = (end - start) / DAY;
  const count = (g) => keyOf(g, end - 1) - keyOf(g, start) + 1;
  let group = GROUPS.includes(requested) ? requested : days <= 2 ? "hour" : days <= 92 ? "day" : days <= 400 ? "week" : "month";
  if (group === "hour" && days > 2) group = "day"; // hourly is only for one or two days
  while (count(group) > 400) group = GROUPS[GROUPS.indexOf(group) + 1];
  return group;
}

// ---------- helpers ----------
const pct = (now, before) => (before ? Math.round(((now - before) / before) * 1000) / 10 : now ? null : 0); // null = "new" (nothing before)
const round = (n) => Math.round(n * 100) / 100;
const inRange = (from, to) => ({ $gte: new Date(from), $lt: new Date(to) });
const ORDER_FIELDS = "createdAt totalPrice itemsPrice paymentStatus paymentMethod status payment.mode items user request.refundAmount";

async function loadDashboard(query) {
  const range = resolveRange(query);
  if (range.error) return range;
  const { start, end, prevStart, prevEnd } = range;
  const group = pickGroup(query.group, start, end);
  const shift = start - prevStart; // moves a previous-period date onto the matching current bucket

  const [orders, prevOrders, newCustomers, prevNewCustomers, customersBefore, products, lowList, failedCheckouts, prevFailedCheckouts, pendingShipments, pendingRefunds, last24h, openRequests] =
    await Promise.all([
      Order.find({ createdAt: inRange(start, end) }).select(ORDER_FIELDS).lean(),
      Order.find({ createdAt: inRange(prevStart, prevEnd) }).select(ORDER_FIELDS).lean(),
      User.find({ role: "user", createdAt: inRange(start, end) }).select("createdAt").lean(),
      User.countDocuments({ role: "user", createdAt: inRange(prevStart, prevEnd) }),
      User.countDocuments({ role: "user", createdAt: { $lt: new Date(start) } }),
      Product.find().select("stock isActive").lean(),
      Product.find({ stock: { $lte: LOW_STOCK } }).select("name stock images isActive price").sort({ stock: 1, name: 1 }).limit(8).lean(),
      Checkout.countDocuments({ status: "failed", updatedAt: inRange(start, end) }),
      Checkout.countDocuments({ status: "failed", updatedAt: inRange(prevStart, prevEnd) }),
      Order.countDocuments({ status: { $in: ["Pending", "Confirmed"] } }),
      Order.countDocuments({ status: "Cancelled", paymentStatus: "Paid" }),
      Order.countDocuments({ createdAt: { $gte: new Date(Date.now() - DAY) } }),
      Order.countDocuments({ "request.status": { $in: ["Pending", "Processing"] } }),
    ]);

  const paid = (list) => list.filter((o) => o.paymentStatus === "Paid");
  const sumTotal = (list) => list.reduce((s, o) => s + (o.totalPrice || 0), 0);
  const curPaid = paid(orders);
  const prevPaid = paid(prevOrders);
  const revenue = sumTotal(curPaid);
  const prevRevenue = sumTotal(prevPaid);

  // ---- time series (current and previous period on the same buckets) ----
  const firstKey = keyOf(group, start);
  const lastKey = keyOf(group, end - 1);
  const series = [];
  for (let k = firstKey; k <= lastKey; k++) {
    series.push({ start: new Date(Math.max(startOfKey(group, k), start)).toISOString(), revenue: 0, orders: 0, customers: 0, prevRevenue: 0, prevOrders: 0 });
  }
  const at = (t) => series[keyOf(group, t) - firstKey];
  for (const o of orders) {
    const b = at(+o.createdAt);
    if (!b) continue;
    b.orders++;
    if (o.paymentStatus === "Paid") b.revenue += o.totalPrice;
  }
  for (const o of prevOrders) {
    const b = at(+o.createdAt + shift);
    if (!b) continue;
    b.prevOrders++;
    if (o.paymentStatus === "Paid") b.prevRevenue += o.totalPrice;
  }
  for (const u of newCustomers) {
    const b = at(+u.createdAt);
    if (b) b.customers++;
  }

  // ---- order status ----
  const byStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  for (const o of orders) if (o.status in byStatus) byStatus[o.status]++;

  // ---- payments ----
  const count = (list, fn) => list.filter(fn).length;
  const isCod = (o) => o.paymentMethod === "COD";
  const refunded = orders.filter((o) => o.paymentStatus === "Refunded");
  const methods = {};
  for (const o of curPaid) {
    const name = isCod(o) ? "cod" : String(o.payment?.mode || "online").toLowerCase();
    methods[name] = methods[name] || { count: 0, amount: 0 };
    methods[name].count++;
    methods[name].amount += o.totalPrice;
  }
  const failedOrders = count(orders, (o) => o.paymentStatus === "Failed");
  const prevFailed = count(prevOrders, (o) => o.paymentStatus === "Failed") + prevFailedCheckouts;

  // ---- top products (paid orders only) ----
  const sold = new Map();
  const addSold = (list, field) => {
    for (const o of list)
      for (const i of o.items || []) {
        const id = String(i.product || i.name);
        const p = sold.get(id) || { id, product: i.product, name: i.name, image: i.image, units: 0, revenue: 0, prevUnits: 0 };
        if (field === "units") {
          p.units += i.qty;
          p.revenue += i.price * i.qty;
        } else p.prevUnits += i.qty;
        sold.set(id, p);
      }
  };
  addSold(curPaid, "units");
  addSold(prevPaid, "prev");
  const itemsRevenue = curPaid.reduce((s, o) => s + (o.itemsPrice ?? (o.items || []).reduce((a, i) => a + i.price * i.qty, 0)), 0);
  const top = [...sold.values()].filter((p) => p.units > 0).sort((a, b) => b.revenue - a.revenue || b.units - a.units).slice(0, 5);
  const topInfo = await Product.find({ _id: { $in: top.map((p) => p.product).filter(Boolean) } })
    .select("name images stock isActive category")
    .populate("category", "name")
    .lean();
  const infoById = new Map(topInfo.map((p) => [String(p._id), p]));

  // ---- recent orders ----
  const recent = await Order.find({ createdAt: inRange(start, end) })
    .select("createdAt totalPrice paymentStatus paymentMethod status items shippingAddress.fullName user")
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .limit(8)
    .lean();

  const inventory = {
    total: products.length,
    active: count(products, (p) => p.isActive !== false),
    inactive: count(products, (p) => p.isActive === false),
    lowStock: count(products, (p) => p.stock > 0 && p.stock <= LOW_STOCK),
    outOfStock: count(products, (p) => p.stock <= 0),
    lowStockLimit: LOW_STOCK,
    critical: lowList.map((p) => ({ _id: p._id, name: p.name, stock: p.stock, isActive: p.isActive !== false, image: p.images?.[0]?.url })),
  };

  return {
    range: { preset: range.preset, from: new Date(start).toISOString(), to: new Date(end).toISOString(), prevFrom: new Date(prevStart).toISOString(), prevTo: new Date(prevEnd).toISOString(), group },
    kpis: {
      revenue: { value: revenue, previous: prevRevenue, change: pct(revenue, prevRevenue) },
      orders: { value: orders.length, previous: prevOrders.length, change: pct(orders.length, prevOrders.length) },
      customers: {
        value: customersBefore + newCustomers.length,
        new: newCustomers.length,
        previousNew: prevNewCustomers,
        change: pct(newCustomers.length, prevNewCustomers),
      },
      // Products have no purchase-cost field, so profit can't be calculated honestly
      profit: { available: false, reason: "Add product cost prices to calculate" },
      averageOrderValue: curPaid.length ? round(revenue / curPaid.length) : 0,
    },
    series,
    orderStatus: { total: orders.length, byStatus, notTracked: ["Processing", "Returned"] },
    inventory,
    payments: {
      successful: curPaid.length,
      pending: count(orders, (o) => o.paymentStatus === "Pending"),
      failed: failedOrders + failedCheckouts,
      failedChange: pct(failedOrders + failedCheckouts, prevFailed),
      codOrders: count(orders, isCod),
      refunds: { count: refunded.length, amount: refunded.reduce((s, o) => s + (o.request?.refundAmount ?? o.totalPrice ?? 0), 0) },
      onlineRevenue: sumTotal(curPaid.filter((o) => !isCod(o))),
      codRevenue: sumTotal(curPaid.filter(isCod)),
      methods: Object.entries(methods)
        .map(([method, v]) => ({ method, ...v }))
        .sort((a, b) => b.amount - a.amount),
      attempts: curPaid.length + failedOrders + failedCheckouts,
    },
    topProducts: top.map((p) => {
      const info = p.product ? infoById.get(String(p.product)) : null;
      return {
        _id: info?._id || null,
        name: info?.name || p.name,
        image: info?.images?.[0]?.url || p.image || null,
        category: info?.category?.name || null,
        units: p.units,
        revenue: p.revenue,
        stock: info ? info.stock : null,
        isActive: info ? info.isActive !== false : false,
        share: itemsRevenue ? round((p.revenue / itemsRevenue) * 100) : 0,
        unitsChange: pct(p.units, p.prevUnits),
      };
    }),
    recentOrders: recent.map((o) => ({
      _id: o._id,
      createdAt: o.createdAt,
      customer: o.user?.name || o.shippingAddress?.fullName || "Deleted customer",
      email: o.user?.email || "",
      items: (o.items || []).map((i) => ({ name: i.name, qty: i.qty, image: i.image })),
      totalPrice: o.totalPrice,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod,
      status: o.status,
    })),
    alerts: {
      newOrders24h: last24h,
      lowStock: inventory.lowStock,
      outOfStock: inventory.outOfStock,
      pendingShipments,
      failedPayments: failedOrders + failedCheckouts,
      pendingRefunds,
      returnRequests: openRequests, // cancellation + return requests waiting for the admin
    },
    generatedAt: new Date().toISOString(),
  };
}

// GET /api/orders/dashboard?range=30d&group=day   or   ?range=custom&from=2026-12-01&to=2026-12-14   (admin)
export const getDashboard = async (req, res) => {
  const data = await loadDashboard(req.query);
  if (data.error) return res.status(400).json({ message: data.error });
  res.json(data);
};

// GET /api/orders/dashboard/export?range=...   (admin)  → sales report as a CSV file
export const exportDashboard = async (req, res) => {
  const range = resolveRange(req.query);
  if (range.error) return res.status(400).json({ message: range.error });
  const [data, orders] = await Promise.all([
    loadDashboard(req.query),
    Order.find({ createdAt: inRange(range.start, range.end) }).populate("user", "name email").sort({ createdAt: -1 }).lean(),
  ]);

  const day = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "2-digit", month: "short", year: "numeric" });
  const time = (t) => new Date(t).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
  const cell = (v) => {
    const s = v === null || v === undefined ? "" : String(v);
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // stops spreadsheet formula injection
    return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  };
  const rows = [
    ["LUNOVRA Sales Report"],
    ["Period", `${day(range.start)} to ${day(range.end - 1)}`],
    ["Generated", time(Date.now())],
    [],
    ["Summary", "Value"],
    ["Revenue (paid orders, INR)", data.kpis.revenue.value],
    ["Orders", data.kpis.orders.value],
    ["Paid orders", data.payments.successful],
    ["Average order value (INR)", data.kpis.averageOrderValue],
    ["New customers", data.kpis.customers.new],
    ["Refunds", `${data.payments.refunds.count} (INR ${data.payments.refunds.amount})`],
    ["Open cancel / return requests", data.alerts.returnRequests],
    ["Failed payments", data.payments.failed],
    ["Net profit", "Unavailable - products have no cost price"],
    [],
    ["Order ID", "Date", "Customer", "Email", "Phone", "City", "Items", "Items (INR)", "Delivery (INR)", "Total (INR)", "Payment method", "Payment mode", "Payment status", "Order status", "Payment ID"],
    ...orders.map((o) => [
      `#${String(o._id).slice(-8).toUpperCase()}`,
      time(o.createdAt),
      o.user?.name || o.shippingAddress?.fullName || "",
      o.user?.email || "",
      o.shippingAddress?.phone || "",
      o.shippingAddress?.city || "",
      (o.items || []).map((i) => `${i.name} x${i.qty}`).join("; "),
      o.itemsPrice,
      o.deliveryCharge,
      o.totalPrice,
      o.paymentMethod,
      o.payment?.mode || "",
      o.paymentStatus,
      o.status,
      o.payment?.paymentId || "",
    ]),
  ];
  const csv = "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
  const name = `lunovra-sales-${new Date(range.start + IST).toISOString().slice(0, 10)}-to-${new Date(range.end - 1 + IST).toISOString().slice(0, 10)}.csv`;
  res.setHeader("Content-Type", "text/csv; charset=utf-8");
  res.setHeader("Content-Disposition", `attachment; filename="${name}"`);
  res.send(csv);
};
