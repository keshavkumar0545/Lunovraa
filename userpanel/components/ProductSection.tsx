import Link from "next/link";
import ProductCard from "./ProductCard";
import { getData, ProductList } from "@/lib/api";

type Props = {
  title: string;
  query: string; // e.g. "featured=true&limit=8"
  viewAllHref?: string;
  hideIfEmpty?: boolean;
};

export default async function ProductSection({ title, query, viewAllHref = "/products", hideIfEmpty }: Props) {
  const data = await getData<ProductList>(`/api/products?${query}`, { products: [], page: 1, pages: 0, total: 0 });
  if (hideIfEmpty && data.products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-serif font-bold text-stone-900">{title}</h2>
        <Link href={viewAllHref} className="text-amber-700 font-medium hover:underline">View All →</Link>
      </div>
      {data.products.length === 0 ? (
        <p className="text-stone-500 bg-white rounded-2xl p-8 text-center">No products yet. Add some from the admin panel.</p>
      ) : (
        <ProductGrid>
          {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
        </ProductGrid>
      )}
    </section>
  );
}

export function ProductGrid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">{children}</div>;
}

export function ProductsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div className="h-8 w-56 bg-stone-200 rounded mb-8 animate-pulse" />
      <ProductGrid>
        {Array.from({ length: count }).map((_, i) => (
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