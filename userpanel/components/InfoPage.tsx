import Link from "next/link";
import type { ReactNode } from "react";
import { getSite } from "@/lib/getSite";
import { POLICY_LINKS } from "@/lib/site";

// Shared layout for About, Contact and policy pages
export default function InfoPage({ eyebrow, title, intro, updated, children, current }: {
  eyebrow: string;
  title: string;
  intro?: string;
  updated?: string;
  current: string; // this page's link, to highlight it in the side menu
  children: ReactNode;
}) {
  return (
    <div className="lv-wrap lv-page">
      <nav className="lv-crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / {title}
      </nav>
      <span className="lv-eyebrow lv-center">{eyebrow}</span>
      <h1 className="lv-page-title">{title}</h1>
      {intro && <p className="lv-center lv-muted" style={{ maxWidth: 640, margin: "0 auto", lineHeight: 1.7 }}>{intro}</p>}
      {updated && <p className="lv-center lv-muted" style={{ fontSize: 12.5, marginTop: 10 }}>Last updated: {updated}</p>}

      <div className="lv-chips" style={{ marginTop: 28 }}>
        {POLICY_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={`lv-chip ${l.href === current ? "lv-chip-on" : ""}`}>{l.label}</Link>
        ))}
      </div>

      <article className="lv-prose min-w-0">{children}</article>
    </div>
  );
}

// Section with a heading inside a policy page
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <h2>{title}</h2>
      <div className="space-y-3 text-stone-700 leading-relaxed">{children}</div>
    </section>
  );
}

// "Questions? Contact us" box at the end of policy pages
export async function ContactNote() {
  const SITE = await getSite();
  return (
    <div className="lv-checkout-card mt-12">
      <p className="font-medium">Questions about this policy?</p>
      <p className="text-sm text-stone-600 mt-1">
        Email <a href={`mailto:${SITE.email}`} className="text-brass-700 underline">{SITE.email}</a> or call{" "}
        <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="text-brass-700 underline">{SITE.phone}</a> ({SITE.hours}).
      </p>
    </div>
  );
}
