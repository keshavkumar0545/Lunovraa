import Link from "next/link";
import Icon from "./Icons";
import { SITE } from "@/lib/site";

// Dark, gold hero — matches the LUNOVRA catalog cover
export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-ink text-ivory">
      <div className="absolute -top-40 -right-20 w-[34rem] h-[34rem] rounded-full bg-brass-500/15 blur-3xl" />
      <div className="absolute bottom-0 -left-32 w-96 h-96 rounded-full bg-brass-400/10 blur-3xl" />

      <div className="relative max-w-7xl mx-auto px-6 py-16 md:py-24 grid md:grid-cols-12 gap-12 items-center">
        <div className="md:col-span-6 lg:col-span-5">
          <p className="eyebrow !text-brass-300 mb-6">Product Catalog 2026 · {SITE.motto}</p>
          <h1 className="font-display text-5xl sm:text-6xl lg:text-7xl leading-[0.95] font-semibold">
            Elegant display.
            <br />
            <span className="italic text-brass-300">Timeless spaces.</span>
          </h1>
          <p className="text-ivory/70 text-lg mt-7 max-w-md leading-relaxed font-light">
            Display stands, designer candle holders, pendant lights and kitchen organizers — crafted in metal and
            finished by hand in Moradabad.
          </p>
          <div className="flex flex-wrap gap-3 mt-10">
            <Link href="/#shop" className="btn-primary !bg-brass-400 !text-ink hover:!bg-brass-300">
              Shop the Collection <Icon name="arrow" className="w-4 h-4" />
            </Link>
            <Link href="/#collections" className="btn-outline !border-ivory/40 !text-ivory hover:!bg-ivory hover:!text-ink">
              Explore Collections
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-3 mt-12 text-sm text-ivory/70">
            <span className="flex items-center gap-2"><Icon name="truck" className="w-5 h-5 text-brass-300" /> Free delivery</span>
            <span className="flex items-center gap-2"><Icon name="shield" className="w-5 h-5 text-brass-300" /> Secure UPI</span>
            <span className="flex items-center gap-2"><Icon name="sparkle" className="w-5 h-5 text-brass-300" /> Premium metal</span>
          </div>
        </div>

        <div className="md:col-span-6 lg:col-span-7 relative">
          <div className="grid grid-cols-5 gap-4">
            <img src="/catalog/hero-candles.jpg" alt="LUNOVRA candle holders" className="col-span-3 w-full h-[380px] md:h-[500px] object-cover rounded-[2rem] ring-1 ring-brass-300/30" />
            <div className="col-span-2 flex flex-col gap-4 pt-12">
              <img src="/catalog/hero-mugtree.jpg" alt="LUNOVRA mug tree" className="w-full h-[180px] md:h-[240px] object-cover rounded-[1.5rem] ring-1 ring-brass-300/30" />
              <img src="/catalog/hero-pendant.jpg" alt="LUNOVRA pendant light" className="w-full h-[160px] md:h-[210px] object-cover rounded-[1.5rem] ring-1 ring-brass-300/30" />
            </div>
          </div>
          <div className="hidden sm:flex absolute -bottom-6 left-6 bg-ivory text-ink rounded-2xl px-5 py-4 items-center gap-3 shadow-2xl">
            <span className="w-10 h-10 rounded-full bg-ink text-brass-300 flex items-center justify-center">
              <Icon name="sparkle" />
            </span>
            <div>
              <p className="font-display text-xl font-semibold leading-none">100+ designs</p>
              <p className="text-xs text-stone-500 mt-1">Home, retail, gifting &amp; export</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}