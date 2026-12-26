import Link from "next/link";
import { Suspense } from "react";
import ProductCard from "@/components/ProductCard";
import SortSelect from "@/components/store/SortSelect";
import { Category, getData, ProductList, withProducts } from "@/lib/api";

type Search = Record<string, string | string[] | undefined>;

// Collection page: /products, /products?category=slug, /products?search=...
export default function ProductsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<CollectionSkeleton />}>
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

  const query = new URLSearchParams({ ...current, limit: "16" });
  const [data, categories] = await Promise.all([
    getData<ProductList>(`/api/products?${query}`, { products: [], page: 1, pages: 0, total: 0 }),
    getData<Category[]>("/api/categories", []),
  ]);

  // Link that keeps the current filters and changes some of them
  const href = (changes: Record<string, string | undefined>) => {
    const p = new URLSearchParams(current);
    if (!("page" in changes)) p.delete("page");
    Object.entries(changes).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)));
    const qs = p.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  const active = categories.find((c) => c.slug === current.category);
  const chips = withProducts(categories); // empty categories are not shown as filters
  const title = current.search ? `Search: “${current.search}”` : active?.name || "All Products";
  const page = data.page || 1;

  return (
    <div className="lv-wrap lv-page">
      <nav className="lv-crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / {active || current.search ? <><Link href="/products">Shop</Link> / {title}</> : "Shop"}
      </nav>
      <h1 className="lv-page-title">{title}</h1>

      <div className="lv-chips">
        <Link href={href({ category: undefined, search: undefined })} className={`lv-chip ${!current.category && !current.search ? "lv-chip-on" : ""}`}>All</Link>
        {chips.map((c) => (
          <Link key={c._id} href={href({ category: c.slug, search: undefined })} className={`lv-chip ${current.category === c.slug ? "lv-chip-on" : ""}`}>
            {c.name}
          </Link>
        ))}
      </div>

      <div className="lv-toolbar">
        <span>{data.total} {data.total === 1 ? "product" : "products"}</span>
        <SortSelect value={current.sort || "newest"} />
      </div>

      {data.products.length === 0 ? (
        <div className="lv-empty">
          <p>No products found.</p>
          <Link href="/products">See all products</Link>
        </div>
      ) : (
        <div className="lv-grid">
          {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}

      {data.pages > 1 && (
        <nav className="lv-pager" aria-label="Pages">
          {page > 1 ? <Link href={href({ page: String(page - 1) })} className="lv-btn lv-btn-ghost">← Previous</Link> : <span />}
          <span className="lv-muted">Page {page} of {data.pages}</span>
          {page < data.pages ? <Link href={href({ page: String(page + 1) })} className="lv-btn lv-btn-ghost">Next →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}

function CollectionSkeleton() {
  return (
    <div className="lv-wrap lv-page">
      <div className="h-10 w-64 mx-auto bg-sand animate-pulse mb-10" />
      <div className="lv-grid">
        {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[3/4] bg-sand animate-pulse" />)}
      </div>
    </div>
  );
}
