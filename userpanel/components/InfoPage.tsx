import Link from "next/link";
import type { ReactNode } from "react";
import { POLICY_LINKS, SITE } from "@/lib/site";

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
    <>
      <div className="bg-ink text-ivory">
        <div className="max-w-5xl mx-auto px-6 py-16">
          <p className="eyebrow !text-brass-300 mb-3">{eyebrow}</p>
          <h1 className="font-display text-5xl md:text-6xl font-semibold">{title}</h1>
          {intro && <p className="text-ivory/70 mt-4 max-w-2xl text-lg font-light leading-relaxed">{intro}</p>}
          {updated && <p className="text-xs text-ivory/50 mt-5">Last updated: {updated}</p>}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-6 py-14 grid md:grid-cols-[200px_1fr] gap-12">
        <nav className="text-sm md:sticky md:top-32 h-fit">
          <p className="eyebrow !text-ink mb-3">Help</p>
          <ul className="no-scrollbar flex md:flex-col gap-1 overflow-x-auto -mx-6 px-6 md:mx-0 md:px-0">
            {POLICY_LINKS.map((l) => (
              <li key={l.href} className="shrink-0">
                <Link href={l.href} className={`block px-3 py-2 rounded-lg whitespace-nowrap ${l.href === current ? "bg-ink text-ivory" : "hover:bg-sand"}`}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <article className="min-w-0">{children}</article>
      </div>
    </>
  );
}

// Section with a heading inside a policy page
export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-10">
      <h2 className="font-display text-3xl font-semibold mb-4">{title}</h2>
      <div className="space-y-3 text-stone-700 leading-relaxed">{children}</div>
    </section>
  );
}

// "Questions? Contact us" box at the end of policy pages
export function ContactNote() {
  return (
    <div className="card p-6 mt-12 bg-sand/50">
      <p className="font-medium">Questions about this policy?</p>
      <p className="text-sm text-stone-600 mt-1">
        Email <a href={`mailto:${SITE.email}`} className="text-brass-700 underline">{SITE.email}</a> or call{" "}
        <a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="text-brass-700 underline">{SITE.phone}</a> ({SITE.hours}).
      </p>
    </div>
  );
}