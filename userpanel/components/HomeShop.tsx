import Link from "next/link";
import CategoryTab from "./CategoryTab";
import ProductCard from "./ProductCard";
import { CardSkeleton, ProductGrid } from "./ProductSection";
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
    <section id="shop" className="max-w-7xl mx-auto px-6 pt-20 pb-10 scroll-mt-28">
      <div className="text-center mb-10">
        <p className="eyebrow mb-3">The Shop</p>
        <h2 className="font-display text-4xl md:text-5xl font-semibold">Shop all pieces</h2>
      </div>

      {/* Category buttons (scroll sideways on mobile) */}
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto pb-2 mb-10 md:flex-wrap md:justify-center -mx-6 px-6">
        <CategoryTab href={href("")} active={!category}>All</CategoryTab>
        {categories.map((c) => (
          <CategoryTab key={c._id} href={href(c.slug)} active={c.slug === category}>
            {c.name}
          </CategoryTab>
        ))}
      </div>

      <div className="flex justify-between items-end mb-6 border-b border-linen pb-4">
        <h3 className="font-display text-2xl font-semibold">
          {active ? active.name : category ? "Category not found" : "All Products"}
        </h3>
        <p className="text-sm text-stone-500">
          {data.total > 0 ? `${data.products.length} of ${data.total} pieces` : ""}
        </p>
      </div>

      {data.products.length === 0 ? (
        <div className="card p-14 text-center">
          <p className="font-display text-2xl mb-2">Nothing here yet</p>
          <p className="text-stone-500 mb-6">
            {category ? "No products in this category yet." : "New pieces are arriving soon."}
          </p>
          {category && <Link href="/#shop" scroll={false} className="btn-outline !py-2.5">See all products</Link>}
        </div>
      ) : (
        <ProductGrid>
          {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
        </ProductGrid>
      )}

      {data.products.length < data.total && (
        <div className="text-center mt-12">
          <Link href={href(category, show + PER_PAGE)} scroll={false} className="btn-outline">
            Load more
          </Link>
        </div>
      )}
    </section>
  );
}

export function HomeShopSkeleton() {
  return (
    <section className="max-w-7xl mx-auto px-6 pt-20 pb-10">
      <div className="h-10 w-72 bg-sand rounded mx-auto mb-10 animate-pulse" />
      <div className="flex gap-3 justify-center mb-10">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-10 w-28 bg-sand rounded-full animate-pulse" />
        ))}
      </div>
      <ProductGrid>
        {Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}
      </ProductGrid>
    </section>
  );
}