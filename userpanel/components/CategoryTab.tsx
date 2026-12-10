"use client";
import Link, { useLinkStatus } from "next/link";
import type { ReactNode } from "react";

// One category button on the home page. scroll={false} keeps the page where it is.
export default function CategoryTab({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={`shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-full border text-sm font-medium transition ${
        active
          ? "bg-amber-700 text-white border-amber-700 shadow"
          : "bg-white text-stone-700 border-stone-200 hover:border-amber-600 hover:text-amber-700"
      }`}
    >
      {children}
      <Spinner />
    </Link>
  );
}

// Small spinner while the clicked category is loading
function Spinner() {
  const { pending } = useLinkStatus();
  return pending ? <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" /> : null;
}