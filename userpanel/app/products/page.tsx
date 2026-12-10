import Link from "next/link";
import { Suspense } from "react";
import ProductCard from "@/components/ProductCard";
import { ProductsSkeleton } from "@/components/ProductSection";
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
  const title = current.search ? `Results for “${current.search}”` : activeCategory?.name || "All Products";
  const page = data.page || 1;
  const activeSort = current.sort || "newest";

  return (
    <div className="max-w-7xl mx-auto px-4 py-10 grid lg:grid-cols-[240px_1fr] gap-8">
      <aside className="space-y-8">
        <div>
          <h3 className="font-semibold text-stone-900 mb-3">Categories</h3>
          <ul className="space-y-1">
            <li>
              <Link href={href({ category: undefined })}
                className={`block px-3 py-2 rounded-lg ${!current.category ? "bg-amber-100 text-amber-800 font-medium" : "hover:bg-stone-100"}`}>
                All
              </Link>
            </li>
            {categories.map((c) => (
              <li key={c._id}>
                <Link href={href({ category: c.slug })}
                  className={`block px-3 py-2 rounded-lg ${current.category === c.slug ? "bg-amber-100 text-amber-800 font-medium" : "hover:bg-stone-100"}`}>
                  {c.icon} {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <form action="/products" className="space-y-3">
          <h3 className="font-semibold text-stone-900">Price (₹)</h3>
          {current.search && <input type="hidden" name="search" value={current.search} />}
          {current.category && <input type="hidden" name="category" value={current.category} />}
          {current.sort && <input type="hidden" name="sort" value={current.sort} />}
          <div className="flex gap-2">
            <input name="minPrice" type="number" min="0" placeholder="Min" defaultValue={current.minPrice} className="w-full border border-stone-300 rounded-lg px-3 py-2" />
            <input name="maxPrice" type="number" min="0" placeholder="Max" defaultValue={current.maxPrice} className="w-full border border-stone-300 rounded-lg px-3 py-2" />
          </div>
          <button className="w-full bg-amber-700 text-white py-2 rounded-lg hover:bg-amber-800">Apply</button>
        </form>
      </aside>

      <section>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-serif font-bold text-stone-900">{title}</h1>
            <p className="text-stone-500 mt-1">{data.total} products</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {sorts.map((s) => (
              <Link key={s.value} href={href({ sort: s.value })}
                className={`text-sm px-3 py-1.5 rounded-full border ${activeSort === s.value ? "bg-amber-700 text-white border-amber-700" : "border-stone-300 hover:border-amber-700"}`}>
                {s.label}
              </Link>
            ))}
          </div>
        </div>

        {data.products.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center">
            <div className="text-5xl mb-3">🔍</div>
            <p className="text-stone-600 mb-4">No products found.</p>
            <Link href="/products" className="text-amber-700 font-medium hover:underline">Clear all filters</Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
            {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
          </div>
        )}

        {data.pages > 1 && (
          <div className="flex justify-center items-center gap-4 mt-10">
            {page > 1 ? <Link href={href({ page: String(page - 1) })} className="px-4 py-2 border border-stone-300 rounded-lg hover:bg-stone-100">← Previous</Link> : <span />}
            <span className="text-stone-600">Page {page} of {data.pages}</span>
            {page < data.pages ? <Link href={href({ page: String(page + 1) })} className="px-4 py-2 border border-stone-300 rounded-lg hover:bg-stone-100">Next →</Link> : <span />}
          </div>
        )}
      </section>
    </div>
  );
}