import Link from "next/link";
import Icon from "./Icons";
import { COLLECTIONS } from "@/lib/site";

// The catalog collections, as big photo tiles
export default function Collections() {
  return (
    <section id="collections" className="max-w-7xl mx-auto px-6 pt-20 scroll-mt-28">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-10">
        <div>
          <p className="eyebrow mb-3">Our Collections</p>
          <h2 className="font-display text-4xl md:text-5xl font-semibold">Designed to display</h2>
        </div>
        <p className="text-stone-500 max-w-md">
          From gallery-style plate stands to sculptural candle holders — every piece is crafted in metal for a clean, modern look.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {COLLECTIONS.map((c, i) => (
          <Link
            key={c.slug}
            href={`/products?category=${c.slug}`}
            className={`group relative overflow-hidden rounded-2xl bg-sand ${i === 0 ? "col-span-2 row-span-2 aspect-square lg:aspect-auto" : i >= 5 ? "aspect-[4/5] lg:col-span-2 lg:aspect-[16/9]" : "aspect-[4/5]"}`}
          >
            <img src={c.image} alt={c.name} className="absolute inset-0 w-full h-full object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-5 md:p-6 text-ivory">
              <h3 className={`font-display font-semibold leading-tight ${i === 0 ? "text-3xl md:text-4xl" : "text-lg md:text-2xl"}`}>{c.name}</h3>
              <p className={`text-xs md:text-sm text-ivory/75 mt-1 line-clamp-2 ${i === 0 ? "" : "hidden md:block"}`}>{c.note}</p>
              <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-brass-300 mt-3 opacity-90 group-hover:gap-2.5 transition-all">
                Shop <Icon name="arrow" className="w-3.5 h-3.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}