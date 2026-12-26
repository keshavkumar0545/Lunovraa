import type { Metadata } from "next";
import Link from "next/link";
import InfoPage, { Section } from "@/components/InfoPage";
import { COLLECTIONS, fullAddress } from "@/lib/site";
import { getSite } from "@/lib/getSite";

export const metadata: Metadata = { title: "About Us" };

export default async function AboutPage() {
  const SITE = await getSite();
  return (
    <InfoPage eyebrow="Our story" title="Premium by design." intro={`${SITE.name} creates metal display stands, candle holders, lighting and kitchen organizers that bring a refined, gallery-inspired presence to everyday spaces.`} current="/about">
      <img src="/catalog/story.jpg" alt="LUNOVRA styled table" className="w-full h-72 object-cover rounded-2xl mb-10" />

      <Section title="Who we are">
        <p>
          {SITE.name} is a home décor brand from Moradabad, Uttar Pradesh — India&apos;s brass and metal-craft city. Our pieces
          are crafted in metal and finished for a clean, modern look that complements homes, studios, retail displays and gifting.
        </p>
        <p>
          Our philosophy is simple: <em>minimal form, reliable support</em>. A display stand should keep attention on what it holds;
          a candle holder should make a room feel warmer; a kitchen organizer should make every day a little easier.
        </p>
      </Section>

      <Section title="What we make">
        <ul className="grid sm:grid-cols-2 gap-3 !mt-5">
          {COLLECTIONS.map((c) => (
            <li key={c.slug}>
              <Link href={`/products?category=${c.slug}`} className="flex gap-3 items-center card p-3 hover:border-brass-300">
                <img src={c.image} alt="" className="w-14 h-14 rounded-lg object-cover" />
                <span>
                  <span className="block font-medium text-ink">{c.name}</span>
                  <span className="block text-xs text-stone-500">{c.note}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Why customers choose us">
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Premium metal</strong> — strong construction for confident display.</li>
          <li><strong>Versatile use</strong> — for plates, frames, books, art, candles and kitchen essentials.</li>
          <li><strong>Modern finish</strong> — minimal silhouettes in timeless black and gold.</li>
          <li><strong>Dealer ready</strong> — designed for home, retail and export presentation.</li>
          <li><strong>Free delivery</strong> across India and secure UPI payments through Razorpay.</li>
        </ul>
      </Section>

      <Section title="Business details">
        <dl className="card p-6 grid sm:grid-cols-[160px_1fr] gap-x-6 gap-y-2 text-sm">
          <dt className="text-stone-500">Trade name</dt><dd>{SITE.name}</dd>
          <dt className="text-stone-500">Legal name</dt><dd>{SITE.legalName}</dd>
          <dt className="text-stone-500">Constitution</dt><dd>{SITE.constitution}</dd>
          <dt className="text-stone-500">GSTIN</dt><dd>{SITE.gstin}</dd>
          <dt className="text-stone-500">Registered address</dt><dd>{fullAddress(SITE)}</dd>
          <dt className="text-stone-500">Email</dt><dd>{SITE.email}</dd>
          <dt className="text-stone-500">Phone</dt><dd>{SITE.phone}</dd>
        </dl>
      </Section>
    </InfoPage>
  );
}
