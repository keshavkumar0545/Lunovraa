import Link from "next/link";
import CategoryTab from "./CategoryTab";
import ProductCard from "./ProductCard";
import { ProductGrid } from "./ProductSection";
import { Category, getData, ProductList } from "@/lib/api";

type Search = Record<string, string | string[] | undefined>;

const PER_PAGE = 12;

// Home page shop: category buttons on top, products of the selected category below
export default async function HomeShop({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const category = typeof sp.category === "string" ? sp.category : "";
  const show = Math.min(Math.max(Number(sp.show) || PER_PAGE, PER_PAGE), 120);

  const query = new URLSearchParams({ limit: String(show), sort: "newest" });
  if (category) query.set("category", category);

  const [categories, data] = await Promise.all([
    getData<Category[]>("/api/categories", []),
    getData<ProductList>(`/api/products?${query}`, { products: [], page: 1, pages: 0, total: 0 }),
  ]);

  const active = categories.find((c) => c.slug === category);

  // Link to the home page with a category (and how many products to show)
  const href = (slug: string, count?: number) => {
    const p = new URLSearchParams();
    if (slug) p.set("category", slug);
    if (count) p.set("show", String(count));
    const qs = p.toString();
    return qs ? `/?${qs}` : "/";
  };

  return (
    <section id="shop" className="max-w-7xl mx-auto px-4 py-14 scroll-mt-28">
      <h2 className="text-3xl font-serif font-bold text-stone-900 mb-2 text-center">Shop by Category</h2>
      <p className="text-stone-500 text-center mb-8">Pick a category to see its products</p>

      {/* Category buttons (scroll sideways on mobile) */}
      <div className="flex gap-3 overflow-x-auto pb-3 mb-8 md:flex-wrap md:justify-center">
        <CategoryTab href={href("")} active={!category}>
          <span className="text-lg">🏠</span> All Products
        </CategoryTab>
        {categories.map((c) => (
          <CategoryTab key={c._id} href={href(c.slug)} active={c.slug === category}>
            <span className="text-lg">{c.icon || "🏷️"}</span> {c.name}
          </CategoryTab>
        ))}
      </div>

      <div className="flex justify-between items-end mb-6">
        <h3 className="text-2xl font-serif font-bold text-stone-900">
          {active ? `${active.icon || ""} ${active.name}` : category ? "Category not found" : "All Products"}
        </h3>
        <p className="text-sm text-stone-500">
          {data.total > 0 ? `Showing ${data.products.length} of ${data.total}` : ""}
        </p>
      </div>

      {data.products.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center">
          <div className="text-5xl mb-3">🪴</div>
          <p className="text-stone-600 mb-4">
            {category ? "No products in this category yet." : "No products yet. Add some from the admin panel."}
          </p>
          {category && (
            <Link href="/" scroll={false} className="text-amber-700 font-medium hover:underline">See all products →</Link>
          )}
        </div>
      ) : (
        <ProductGrid>
          {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
        </ProductGrid>
      )}

      {data.products.length < data.total && (
        <div className="text-center mt-10">
          <Link
            href={href(category, show + PER_PAGE)}
            scroll={false}
            className="inline-block border-2 border-amber-700 text-amber-700 font-semibold px-8 py-3 rounded-lg hover:bg-amber-50"
          >
            Show More Products
          </Link>
        </div>
      )}
    </section>
  );
}

export function HomeShopSkeleton() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-14">
      <div className="h-8 w-64 bg-stone-200 rounded mx-auto mb-8 animate-pulse" />
      <div className="flex gap-3 justify-center mb-8">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-11 w-32 bg-stone-200 rounded-full animate-pulse" />
        ))}
      </div>
      <ProductGrid>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="bg-white rounded-2xl overflow-hidden shadow-sm animate-pulse">
            <div className="h-60 bg-stone-200" />
            <div className="p-4 space-y-3">
              <div className="h-4 bg-stone-200 rounded w-3/4" />
              <div className="h-4 bg-stone-200 rounded w-1/3" />
              <div className="h-9 bg-stone-200 rounded" />
            </div>
          </div>
        ))}
      </ProductGrid>
    </section>
  );
}