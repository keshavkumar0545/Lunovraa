import Link from "next/link";
import Icon from "./Icons";
import { getData, ProductList } from "@/lib/api";
import { SITE } from "@/lib/site";

// Dark, gold hero. The photos are your newest products from the database.
export default async function Hero() {
  const data = await getData<ProductList>("/api/products?limit=3&sort=newest", { products: [], page: 1, pages: 0, total: 0 });
  const photos = data.products
    .filter((p) => p.images?.[0]?.url)
    .map((p) => ({ url: p.images[0].url, name: p.name, href: `/product/${p.slug || p._id}` }));

  return (
    <section className="relative overflow-hidden bg-ink text-ivory">
      <div className="absolute -top-40 -right-20 w-[34rem] h-[34rem] rounded-full bg-brass-500/15 blur-3xl" />
      <div className="absolute bottom-0 -left-32 w-96 h-96 rounded-full bg-brass-400/10 blur-3xl" />

      <div className={`relative max-w-7xl mx-auto px-6 py-16 md:py-24 grid gap-12 items-center ${photos.length ? "md:grid-cols-12" : ""}`}>
        <div className={photos.length ? "md:col-span-6 lg:col-span-5" : "max-w-2xl mx-auto text-center"}>
          <p className="eyebrow !text-brass-300 mb-6">{SITE.motto}</p>
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.95] font-semibold">
            Elegant display.
            <br />
            <span className="italic text-brass-300">Timeless spaces.</span>
          </h1>
          <p className={`text-ivory/70 text-lg mt-7 leading-relaxed font-light ${photos.length ? "max-w-md" : "mx-auto max-w-md"}`}>
            Display stands, designer candle holders, pendant lights and kitchen organizers — crafted in metal and
            finished by hand in Moradabad.
          </p>
          <div className={`flex flex-wrap gap-3 mt-10 ${photos.length ? "" : "justify-center"}`}>
            <Link href="/#shop" className="btn-primary !bg-brass-400 !text-ink hover:!bg-brass-300">
              Shop Now <Icon name="arrow" className="w-4 h-4" />
            </Link>
            <Link href="/products" className="btn-outline !border-ivory/40 !text-ivory hover:!bg-ivory hover:!text-ink">
              View All Products
            </Link>
          </div>
          <div className={`flex flex-wrap items-center gap-x-7 gap-y-3 mt-12 text-sm text-ivory/70 ${photos.length ? "" : "justify-center"}`}>
            <span className="flex items-center gap-2"><Icon name="truck" className="w-5 h-5 text-brass-300" /> Free delivery</span>
            <span className="flex items-center gap-2"><Icon name="shield" className="w-5 h-5 text-brass-300" /> Secure UPI</span>
            <span className="flex items-center gap-2"><Icon name="sparkle" className="w-5 h-5 text-brass-300" /> Premium metal</span>
          </div>
        </div>

        {photos.length > 0 && (
          <div className="md:col-span-6 lg:col-span-7 relative">
            {photos.length >= 3 ? (
              <div className="grid grid-cols-5 gap-4">
                <HeroPhoto p={photos[0]} className="col-span-3 h-[380px] md:h-[500px] rounded-[2rem]" />
                <div className="col-span-2 flex flex-col gap-4 pt-12">
                  <HeroPhoto p={photos[1]} className="h-[180px] md:h-[240px] rounded-[1.5rem]" />
                  <HeroPhoto p={photos[2]} className="h-[160px] md:h-[210px] rounded-[1.5rem]" />
                </div>
              </div>
            ) : (
              <div className={`grid gap-4 ${photos.length === 2 ? "grid-cols-2" : ""}`}>
                {photos.map((p) => (
                  <HeroPhoto key={p.href} p={p} className="h-[380px] md:h-[500px] rounded-[2rem]" />
                ))}
              </div>
            )}

            <div className="hidden sm:flex absolute -bottom-6 left-6 bg-ivory text-ink rounded-2xl px-5 py-4 items-center gap-3 shadow-2xl">
              <span className="w-10 h-10 rounded-full bg-ink text-brass-300 flex items-center justify-center">
                <Icon name="sparkle" />
              </span>
              <div>
                <p className="font-display text-xl font-semibold leading-none">
                  {data.total} {data.total === 1 ? "design" : "designs"}
                </p>
                <p className="text-xs text-stone-500 mt-1">Ready to ship</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function HeroPhoto({ p, className }: { p: { url: string; name: string; href: string }; className: string }) {
  return (
    <Link href={p.href} className={`block overflow-hidden ring-1 ring-brass-300/30 ${className}`}>
      <img src={p.url} alt={p.name} className="w-full h-full object-cover transition duration-700 hover:scale-105" />
    </Link>
  );
}

export function HeroSkeleton() {
  return <section className="bg-ink h-[560px] md:h-[640px]" />;
}