import Link from "next/link";
import { Suspense } from "react";
import Icon from "@/components/Icons";
import ProductCard from "@/components/ProductCard";
import { ProductGrid, ProductsSkeleton } from "@/components/ProductSection";
import { Category, getData, ProductList } from "@/lib/api";

type Search = Record<string, string | string[] | undefined>;

const sorts = [
  { value: "newest", label: "Newest" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "rating", label: "Top Rated" },
];

export default function ProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<ProductsSkeleton count={8} />}>
      <ProductsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function ProductsContent({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const current: Record<string, string> = {};
  for (const key of ["search", "category", "sort", "page", "minPrice", "maxPrice"]) {
    const v = sp[key];
    if (typeof v === "string" && v) current[key] = v;
  }

  const query = new URLSearchParams({ ...current, limit: "12" });
  const [data, categories] = await Promise.all([
    getData<ProductList>(`/api/products?${query}`, { products: [], page: 1, pages: 0, total: 0 }),
    getData<Category[]>("/api/categories", []),
  ]);

  // Link that keeps current filters and changes some of them
  const href = (changes: Record<string, string | undefined>) => {
    const p = new URLSearchParams(current);
    if (!("page" in changes)) p.delete("page");
    Object.entries(changes).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    const qs = p.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  const activeCategory = categories.find((c) => c.slug === current.category);
  const title = current.search ? `“${current.search}”` : activeCategory?.name || "All Products";
  const page = data.page || 1;
  const activeSort = current.sort || "newest";
  const hasFilters = !!(current.search || current.category || current.minPrice || current.maxPrice);

  return (
    <>
      {/* Page header */}
      <div className="bg-sand border-b border-linen">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <nav className="text-xs text-stone-500 mb-4 tracking-wide">
            <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span> <span className="text-ink">Shop</span>
          </nav>
          <p className="eyebrow mb-2">{current.search ? "Search results for" : "The Collection"}</p>
          <h1 className="font-display text-5xl font-semibold">{title}</h1>
          <p className="text-stone-500 mt-2">{data.total} {data.total === 1 ? "piece" : "pieces"}</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-10 grid lg:grid-cols-[230px_1fr] gap-10">
        <aside className="space-y-8 lg:sticky lg:top-32 h-fit">
          <div>
            <h3 className="eyebrow !text-ink mb-3">Category</h3>
            <ul className="no-scrollbar flex lg:flex-col gap-1.5 overflow-x-auto -mx-6 px-6 lg:mx-0 lg:px-0">
              <li className="shrink-0">
                <Link href={href({ category: undefined })}
                  className={`block px-4 py-2 rounded-full lg:rounded-lg text-sm whitespace-nowrap ${!current.category ? "bg-ink text-ivory" : "hover:bg-sand"}`}>
                  All
                </Link>
              </li>
              {categories.map((c) => (
                <li key={c._id} className="shrink-0">
                  <Link href={href({ category: c.slug })}
                    className={`block px-4 py-2 rounded-full lg:rounded-lg text-sm whitespace-nowrap ${current.category === c.slug ? "bg-ink text-ivory" : "hover:bg-sand"}`}>
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <form action="/products" className="space-y-3">
            <h3 className="eyebrow !text-ink">Price (₹)</h3>
            {current.search && <input type="hidden" name="search" value={current.search} />}
            {current.category && <input type="hidden" name="category" value={current.category} />}
            {current.sort && <input type="hidden" name="sort" value={current.sort} />}
            <div className="flex items-center gap-2">
              <input name="minPrice" type="number" min="0" placeholder="Min" defaultValue={current.minPrice} className="input !py-2 !px-3" />
              <span className="text-stone-400">–</span>
              <input name="maxPrice" type="number" min="0" placeholder="Max" defaultValue={current.maxPrice} className="input !py-2 !px-3" />
            </div>
            <button className="btn-primary w-full !py-2.5 text-sm">Apply</button>
          </form>

          {hasFilters && (
            <Link href="/products" className="inline-flex items-center gap-1.5 text-sm text-stone-500 hover:text-ink">
              <Icon name="close" className="w-4 h-4" /> Clear all filters
            </Link>
          )}
        </aside>

        <section>
          <div className="no-scrollbar flex items-center gap-2 mb-8 overflow-x-auto">
            <span className="text-sm text-stone-500 mr-1 shrink-0">Sort by</span>
            {sorts.map((s) => (
              <Link key={s.value} href={href({ sort: s.value })}
                className={`shrink-0 text-sm px-4 py-1.5 rounded-full border transition ${activeSort === s.value ? "bg-ink text-ivory border-ink" : "border-linen bg-white hover:border-brass-400"}`}>
                {s.label}
              </Link>
            ))}
          </div>

          {data.products.length === 0 ? (
            <div className="card p-14 text-center">
              <Icon name="search" className="w-10 h-10 mx-auto text-stone-300 mb-4" />
              <p className="font-display text-2xl mb-2">No products found</p>
              <p className="text-stone-500 mb-6">Try a different search or remove some filters.</p>
              <Link href="/products" className="btn-outline !py-2.5">Clear all filters</Link>
            </div>
          ) : (
            <ProductGrid cols={3}>
              {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
            </ProductGrid>
          )}

          {data.pages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-14">
              {page > 1 ? <Link href={href({ page: String(page - 1) })} className="btn-outline !py-2 !px-5 text-sm">← Previous</Link> : <span />}
              <span className="text-sm text-stone-600 px-3">Page {page} of {data.pages}</span>
              {page < data.pages ? <Link href={href({ page: String(page + 1) })} className="btn-outline !py-2 !px-5 text-sm">Next →</Link> : <span />}
            </div>
          )}
        </section>
      </div>
    </>
  );
}