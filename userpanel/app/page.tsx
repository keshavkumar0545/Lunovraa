import Link from "next/link";
import { Suspense } from "react";
import Collections from "@/components/Collections";
import Hero, { HeroSkeleton } from "@/components/Hero";
import HomeShop, { HomeShopSkeleton } from "@/components/HomeShop";
import Icon from "@/components/Icons";
import ProductSection, { ProductsSkeleton } from "@/components/ProductSection";
import { getData, ProductList } from "@/lib/api";
import { SITE } from "@/lib/site";

type Search = Record<string, string | string[] | undefined>;

export default function HomePage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>

      <Suspense fallback={null}>
        <Collections />
      </Suspense>

      {/* All products + category filter */}
      <Suspense fallback={<HomeShopSkeleton />}>
        <HomeShop searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<ProductsSkeleton />}>
        <ProductSection eyebrow="Loved by our customers" title="Bestsellers" query="featured=true&limit=8" hideIfEmpty />
      </Suspense>

      {/* Why LUNOVRA */}
      <Suspense fallback={null}>
        <Story />
      </Suspense>

      {/* How it works */}
      <section className="max-w-7xl mx-auto px-6 pb-6">
        <div className="text-center mb-10">
          <p className="eyebrow mb-3">Simple &amp; safe</p>
          <h2 className="font-display text-4xl font-semibold">How shopping works</h2>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            ["bag", "Pick your pieces", "Add to cart or tap Buy Now on anything you love."],
            ["upi", "Pay by UPI", "Scan the QR or open GPay, PhonePe or Paytm. Secured by Razorpay."],
            ["box", "We pack & ship", `Your order is confirmed instantly and dispatched in ${SITE.dispatchDays}.`],
            ["truck", "Free delivery", "Track every step from My Orders. Updates by email too."],
          ].map(([icon, title, text], i) => (
            <div key={title} className="card p-7 relative">
              <span className="absolute top-6 right-7 font-display text-5xl text-linen font-semibold">0{i + 1}</span>
              <span className="w-12 h-12 rounded-full bg-brass-50 text-brass-600 flex items-center justify-center mb-5">
                <Icon name={icon as "bag"} className="w-6 h-6" />
              </span>
              <h3 className="font-display text-2xl font-semibold">{title}</h3>
              <p className="text-sm text-stone-600 mt-2 leading-relaxed">{text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Trade enquiries (from the catalog) */}
      <section className="max-w-7xl mx-auto px-6 pt-16">
        <div className="rounded-[2rem] border border-brass-200 bg-brass-50 px-8 py-10 md:px-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <p className="eyebrow mb-2">Let&apos;s create better displays</p>
            <h2 className="font-display text-3xl md:text-4xl font-semibold">Dealer · Wholesale · Retail · Export</h2>
            <p className="text-stone-600 mt-2">Bulk orders and custom requirements — talk to our trade team.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <a href={`tel:${SITE.tradePhone.replace(/\s/g, "")}`} className="btn-primary"><Icon name="phone" className="w-4 h-4" /> {SITE.tradePhone}</a>
            <Link href="/contact" className="btn-outline">Send enquiry</Link>
          </div>
        </div>
      </section>
    </>
  );
}

// Brand story. The photo is one of your products (a bestseller if you marked any).
async function Story() {
  const empty = { products: [], page: 1, pages: 0, total: 0 };
  const featured = await getData<ProductList>("/api/products?featured=true&limit=1", empty);
  const latest = featured.products.length ? featured : await getData<ProductList>("/api/products?limit=1&sort=newest", empty);
  const product = latest.products[0];
  const image = product?.images?.[0]?.url;

  return (
    <section className="max-w-7xl mx-auto px-6 py-16">
      <div className={`grid overflow-hidden rounded-[2rem] bg-ink text-ivory ${image ? "md:grid-cols-2" : ""}`}>
        {image && (
          <Link href={`/product/${product.slug || product._id}`} className="block">
            <img src={image} alt={product.name} className="w-full h-72 md:h-full object-cover" />
          </Link>
        )}
        <div className="p-10 md:p-14 flex flex-col justify-center">
          <p className="eyebrow !text-brass-300 mb-4">Minimal form. Reliable support.</p>
          <h2 className="font-display text-4xl md:text-5xl font-semibold leading-tight">
            A refined, <span className="italic text-brass-300">gallery-inspired</span> presence.
          </h2>
          <p className="text-ivory/70 mt-5 leading-relaxed font-light">
            LUNOVRA pieces bring a clean, modern look to plates, frames, books, candles and everyday kitchen essentials —
            for homes, studios, retail displays and gifting.
          </p>
          <div className="grid grid-cols-2 gap-5 mt-8 text-sm">
            {[
              ["Premium metal", "Strong construction for confident display"],
              ["Versatile use", "Plates, frames, books, art & décor"],
              ["Modern finish", "Minimal silhouettes in timeless black & gold"],
              ["Dealer ready", "For home, retail & export presentation"],
            ].map(([title, text]) => (
              <div key={title}>
                <p className="text-brass-300 uppercase tracking-[0.15em] text-xs font-medium">{title}</p>
                <p className="text-ivory/65 mt-1">{text}</p>
              </div>
            ))}
          </div>
          <Link href="/about" className="mt-9 inline-flex items-center gap-2 text-brass-300 hover:text-ivory w-fit">
            Our story <Icon name="arrow" className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}