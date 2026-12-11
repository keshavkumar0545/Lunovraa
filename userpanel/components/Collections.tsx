import Link from "next/link";
import Icon from "./Icons";
import { Category, getData, ProductList } from "@/lib/api";
import { COLLECTIONS } from "@/lib/site";

// Your categories from the database, each with a photo of one of its products.
// Categories with no products are hidden. If there are none, the whole section is hidden.
export default async function Collections() {
  const categories = await getData<Category[]>("/api/categories", []);
  const withProducts = await Promise.all(
    categories.map(async (c) => {
      const data = await getData<ProductList>(`/api/products?category=${c.slug}&limit=1&sort=newest`, { products: [], page: 1, pages: 0, total: 0 });
      return { ...c, total: data.total, image: data.products[0]?.images?.[0]?.url };
    })
  );
  const tiles = withProducts.filter((c) => c.total > 0 && c.image);
  if (tiles.length === 0) return null;

  // Big first tile only when there are enough tiles to fill the grid
  const big = tiles.length >= 3;
  // On computers the grid has 4 columns. Stretch the last tiles so the last row has no empty gap.
  const left = big ? (tiles.length + 3) % 4 : 0; // tiles in the last, unfinished row
  const wide = (i: number) => {
    const fromEnd = tiles.length - i; // 1 = last tile
    if (left === 1 && fromEnd === 1) return "lg:col-span-4 lg:aspect-[3/1]";
    if (left === 2 && fromEnd <= 2) return "lg:col-span-2 lg:aspect-[16/9]";
    if (left === 3 && fromEnd === 1) return "lg:col-span-2 lg:aspect-[16/9]";
    return "";
  };

  return (
    <section id="collections" className="max-w-7xl mx-auto px-6 pt-20 scroll-mt-28">
      <div className="flex flex-wrap justify-between items-end gap-4 mb-10">
        <div>
          <p className="eyebrow mb-3">Our Collections</p>
          <h2 className="font-display text-4xl md:text-5xl font-semibold">Shop by category</h2>
        </div>
        <p className="text-stone-500 max-w-md">Every piece is crafted in metal for a clean, modern look.</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {tiles.map((c, i) => {
          const note = COLLECTIONS.find((x) => x.slug === c.slug)?.note;
          const first = big && i === 0;
          return (
            <Link
              key={c._id}
              href={`/products?category=${c.slug}`}
              className={`group relative overflow-hidden rounded-2xl bg-sand ${first ? "col-span-2 row-span-2 aspect-square lg:aspect-auto" : `aspect-[4/5] ${wide(i)}`}`}
            >
              <img src={c.image} alt={c.name} className="absolute inset-0 w-full h-full object-cover transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/10 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 md:p-6 text-ivory">
                <h3 className={`font-display font-semibold leading-tight ${first ? "text-3xl md:text-4xl" : "text-lg md:text-2xl"}`}>{c.name}</h3>
                {note && <p className={`text-xs md:text-sm text-ivory/75 mt-1 line-clamp-2 ${first ? "" : "hidden md:block"}`}>{note}</p>}
                <span className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.2em] text-brass-300 mt-3 opacity-90 group-hover:gap-2.5 transition-all">
                  {c.total} {c.total === 1 ? "piece" : "pieces"} <Icon name="arrow" className="w-3.5 h-3.5" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}