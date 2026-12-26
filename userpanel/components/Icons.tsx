// Small line icons used across the shop (no extra package needed)
const PATHS = {
  search: "m21 21-4.35-4.35M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14Z",
  bag: "M6 7h12l1 13H5L6 7Zm3 0V6a3 3 0 0 1 6 0v1",
  user: "M20 21a8 8 0 0 0-16 0M12 13a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z",
  box: "M21 8 12 3 3 8m18 0-9 5m9-5v8l-9 5m0-8L3 8m9 5v8M3 8v8l9 5",
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  truck: "M3 6h11v10H3zM14 9h4l3 3v4h-7M7.5 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Zm10 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3Z",
  shield: "M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3 9 2 2 4-4",
  upi: "M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm4 15h2",
  refresh: "M4 4v5h5M20 20v-5h-5M5.5 15a7 7 0 0 0 12.9 1.5M18.5 9A7 7 0 0 0 5.6 7.5",
  sparkle: "M12 3v4m0 10v4M3 12h4m10 0h4M6.3 6.3l2.8 2.8m5.8 5.8 2.8 2.8m0-11.4-2.8 2.8m-5.8 5.8-2.8 2.8",
  arrow: "M5 12h14m-6-6 6 6-6 6",
  check: "M5 12l5 5L20 7",
  mail: "M4 6h16v12H4zM4 7l8 6 8-6",
  phone: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  pin: "M12 21s-7-6.2-7-12a7 7 0 1 1 14 0c0 5.8-7 12-7 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  clock: "M12 7v5l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z",
  trash: "M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3",
  lock: "M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4",
  heart: "M12 20s-7-4.5-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.5-9 9-9 9Z",
  receipt: "M6 3h12v18l-3-2-3 2-3-2-3 2V3Zm3 5h6m-6 4h6m-6 4h3",
} as const;

export type IconName = keyof typeof PATHS;

export default function Icon({ name, className = "w-5 h-5", strokeWidth = 1.5 }: { name: IconName; className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <path d={PATHS[name]} />
    </svg>
  );
}

// LUNOVRA logo: gold serif "L" with a leaf, like the catalog
export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className={`relative w-9 h-9 rounded-md flex items-center justify-center ${light ? "bg-ivory/10" : "bg-ink"}`}>
        <span className="font-display text-[26px] leading-none font-semibold text-brass-300 -mt-0.5">L</span>
        <svg viewBox="0 0 12 12" className="absolute right-1.5 top-1.5 w-2.5 h-2.5 text-brass-300" aria-hidden>
          <path fill="currentColor" d="M11 1C5 1 1.5 4 1 11c1.2-3 3.8-5.6 7-7-2.6 1.8-4.4 4-5.2 6.4C8.4 9.8 11 6.4 11 1Z" />
        </svg>
      </span>
      <span className="leading-none">
        <span className={`block font-display text-[24px] font-semibold tracking-[0.22em] ${light ? "text-ivory" : "text-ink"}`}>LUNOVRA</span>
        <span className={`block text-[8.5px] tracking-[0.42em] uppercase mt-1 ${light ? "text-brass-300" : "text-brass-600"}`}>Premium by Design</span>
      </span>
    </span>
  );
}
