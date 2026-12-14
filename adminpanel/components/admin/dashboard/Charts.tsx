"use client";
import { PointerEvent, useEffect, useRef, useState } from "react";

// Small SVG charts for the dashboard (no chart library needed)

const INDIGO = "#6366F1";
const PREV = "#94A3B8";
const GRID = "#E2E8F0";
const AXIS_TEXT = "#64748B";

// Width of an element, kept up to date when the screen size changes
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

// Smooth line through the points that never overshoots (monotone cubic curve)
function smoothPath(pts: [number, number][]) {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const n = pts.length;
  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx.push(pts[i + 1][0] - pts[i][0]);
    slope.push((pts[i + 1][1] - pts[i][1]) / (dx[i] || 1));
  }
  const t: number[] = [slope[0]];
  for (let i = 1; i < n - 1; i++) t.push(slope[i - 1] * slope[i] <= 0 ? 0 : (3 * (dx[i - 1] + dx[i])) / ((2 * dx[i] + dx[i - 1]) / slope[i - 1] + (dx[i] + 2 * dx[i - 1]) / slope[i]));
  t.push(slope[n - 2]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i] / 3;
    d += ` C${pts[i][0] + h},${pts[i][1] + t[i] * h} ${pts[i + 1][0] - h},${pts[i + 1][1] - t[i + 1] * h} ${pts[i + 1][0]},${pts[i + 1][1]}`;
  }
  return d;
}

// Round axis maximum and 4 evenly spaced ticks
function niceScale(max: number) {
  if (max <= 0) return { top: 4, ticks: [0, 1, 2, 3, 4] };
  const raw = max / 4;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || 10 * mag;
  return { top: step * 4, ticks: [0, 1, 2, 3, 4].map((i) => i * step) };
}

// ---------------- Sparkline (KPI cards) ----------------
export function Sparkline({ values, label }: { values: number[]; label: string }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const h = 36;
  const max = Math.max(...values, 0);
  const pts: [number, number][] =
    values.length > 1 && width > 0
      ? values.map((v, i) => [2 + (i / (values.length - 1)) * (width - 4), max ? h - 3 - (v / max) * (h - 6) : h - 3])
      : [];
  return (
    <div ref={ref} className="h-9 w-full" role="img" aria-label={label}>
      {pts.length > 0 && (
        <svg width={width} height={h} className="block overflow-visible">
          <path d={smoothPath(pts)} fill="none" stroke={INDIGO} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={3} fill={INDIGO} stroke="#fff" strokeWidth={2} />
        </svg>
      )}
    </div>
  );
}

// ---------------- Revenue line chart ----------------
type Point = { label: string; longLabel: string; current: number; previous: number };

export function RevenueChart({
  points,
  format,
  formatAxis,
  currentName = "This period",
  previousName = "Previous period",
}: {
  points: Point[];
  format: (n: number) => string;
  formatAxis: (n: number) => string;
  currentName?: string;
  previousName?: string;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const height = 280;
  const pad = { top: 12, right: 12, bottom: 28, left: 56 };
  const plotW = Math.max(0, width - pad.left - pad.right);
  const plotH = height - pad.top - pad.bottom;
  const { top, ticks } = niceScale(Math.max(0, ...points.map((p) => Math.max(p.current, p.previous))));
  const n = points.length;
  const x = (i: number) => pad.left + (n <= 1 ? plotW / 2 : (i / (n - 1)) * plotW);
  const y = (v: number) => pad.top + plotH - (v / top) * plotH;
  const cur: [number, number][] = points.map((p, i) => [x(i), y(p.current)]);
  const prev: [number, number][] = points.map((p, i) => [x(i), y(p.previous)]);
  const curPath = smoothPath(cur);
  const area = n > 1 ? `${curPath} L${x(n - 1)},${y(0)} L${x(0)},${y(0)} Z` : "";

  // Show at most ~7 x-axis labels so they never overlap
  const every = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(plotW / 80))));

  const onMove = (e: PointerEvent<SVGRectElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - box.left;
    const i = n <= 1 ? 0 : Math.round((px / box.width) * (n - 1));
    setHover(Math.min(n - 1, Math.max(0, i)));
  };

  const h = hover !== null ? points[hover] : null;
  const tipLeft = hover !== null ? Math.min(Math.max(x(hover), 90), width - 90) : 0;

  return (
    <div ref={ref} className="relative w-full select-none" style={{ height }}>
      {width > 0 && (
        <svg width={width} height={height} className="block" role="img" aria-label={`Revenue chart: ${currentName} compared with ${previousName}`}>
          {ticks.map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} strokeDasharray={t === 0 ? undefined : "3 4"} />
              <text x={pad.left - 10} y={y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill={AXIS_TEXT}>
                {formatAxis(t)}
              </text>
            </g>
          ))}
          {points.map((p, i) =>
            i % every === 0 || (i === n - 1 && (n - 1) % every > every / 2) ? (
              <text key={i} x={x(i)} y={height - 8} textAnchor={n === 1 ? "middle" : i === 0 ? "start" : i === n - 1 ? "end" : "middle"} fontSize={11} fill={AXIS_TEXT}>
                {p.label}
              </text>
            ) : null
          )}

          {n > 1 && <path d={smoothPath(prev)} fill="none" stroke={PREV} strokeWidth={2} strokeDasharray="5 5" strokeLinecap="round" />}
          {n > 1 && <path d={area} fill={INDIGO} fillOpacity={0.07} />}
          {n > 1 && <path d={curPath} fill="none" stroke={INDIGO} strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />}
          {n === 1 && <circle cx={cur[0][0]} cy={cur[0][1]} r={5} fill={INDIGO} />}

          {hover !== null && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={pad.top} y2={pad.top + plotH} stroke="#CBD5E1" strokeWidth={1} />
              <circle cx={prev[hover][0]} cy={prev[hover][1]} r={4} fill="#fff" stroke={PREV} strokeWidth={2} />
              <circle cx={cur[hover][0]} cy={cur[hover][1]} r={5} fill={INDIGO} stroke="#fff" strokeWidth={2} />
            </g>
          )}
          <rect
            x={pad.left}
            y={pad.top}
            width={plotW}
            height={plotH}
            fill="transparent"
            onPointerMove={onMove}
            onPointerDown={onMove}
            onPointerLeave={() => setHover(null)}
            style={{ touchAction: "pan-y" }}
          />
        </svg>
      )}

      {h && (
        <div
          className="pointer-events-none absolute top-0 z-10 w-44 -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-lg"
          style={{ left: tipLeft }}
        >
          <p className="mb-1.5 font-medium text-slate-900">{h.longLabel}</p>
          <p className="flex items-center justify-between gap-3 text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 rounded" style={{ background: INDIGO }} />
              {currentName}
            </span>
            <span className="font-semibold text-slate-900 tabular-nums">{format(h.current)}</span>
          </p>
          <p className="mt-1 flex items-center justify-between gap-3 text-slate-600">
            <span className="flex items-center gap-1.5">
              <span className="h-0 w-3 border-t-2 border-dashed" style={{ borderColor: PREV }} />
              {previousName}
            </span>
            <span className="font-medium text-slate-700 tabular-nums">{format(h.previous)}</span>
          </p>
        </div>
      )}
    </div>
  );
}

// ---------------- Doughnut (order status) ----------------
export type Slice = { label: string; value: number; color: string };

export function Doughnut({ slices, total, centerLabel }: { slices: Slice[]; total: number; centerLabel: string }) {
  const [active, setActive] = useState<number | null>(null);
  const size = 188;
  const stroke = 24;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const shown = slices.filter((s) => s.value > 0);
  const gap = shown.length > 1 ? 2 : 0; // 2px white gap between segments
  let offset = 0;
  const pct = (v: number) => (total ? Math.round((v / total) * 1000) / 10 : 0);
  const activeSlice = active !== null ? slices[active] : null;

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" role="img" aria-label={`${centerLabel}: ${total}`}>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#F1F5F9" strokeWidth={stroke} />
          {total > 0 &&
            slices.map((s, i) => {
              if (!s.value) return null;
              const len = (s.value / total) * c;
              const el = (
                <circle
                  key={s.label}
                  cx={size / 2}
                  cy={size / 2}
                  r={r}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={active === i ? stroke + 4 : stroke}
                  strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
                  strokeDashoffset={-offset}
                  opacity={active === null || active === i ? 1 : 0.35}
                  onPointerEnter={() => setActive(i)}
                  onPointerLeave={() => setActive(null)}
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-semibold text-slate-900 tabular-nums">{activeSlice ? activeSlice.value : total}</span>
          <span className="max-w-24 text-xs text-slate-500">{activeSlice ? `${activeSlice.label} · ${pct(activeSlice.value)}%` : centerLabel}</span>
        </div>
      </div>

      <ul className="grid w-full min-w-0 grid-cols-1 gap-1">
        {slices.map((s, i) => (
          <li
            key={s.label}
            onPointerEnter={() => s.value && setActive(i)}
            onPointerLeave={() => setActive(null)}
            className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm ${active === i ? "bg-slate-50" : ""}`}
          >
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="min-w-0 flex-1 truncate text-slate-600">{s.label}</span>
            <span className="font-medium text-slate-900 tabular-nums">{s.value}</span>
            <span className="w-12 text-right text-xs text-slate-500 tabular-nums">{pct(s.value)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}