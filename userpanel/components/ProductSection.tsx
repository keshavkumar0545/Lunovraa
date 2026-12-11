import Link from "next/link";
import Icon from "./Icons";
import ProductCard from "./ProductCard";
import { getData, ProductList } from "@/lib/api";

type Props = {
  title: string;
  eyebrow?: string;
  query: string; // e.g. "featured=true&limit=8"
  viewAllHref?: string;
  hideIfEmpty?: boolean;
};

export default async function ProductSection({ title, eyebrow, query, viewAllHref = "/products", hideIfEmpty }: Props) {
  const data = await getData<ProductList>(`/api/products?${query}`, { products: [], page: 1, pages: 0, total: 0 });
  if (hideIfEmpty && data.products.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-6 py-14">
      <div className="flex justify-between items-end mb-9 gap-4">
        <div>
          {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
          <h2 className="font-display text-4xl font-semibold">{title}</h2>
        </div>
        <Link href={viewAllHref} className="shrink-0 inline-flex items-center gap-2 text-sm font-medium hover:text-brass-600">
          View all <Icon name="arrow" className="w-4 h-4" />
        </Link>
      </div>
      {data.products.length === 0 ? (
        <p className="card text-stone-500 p-10 text-center">No products yet.</p>
      ) : (
        <ProductGrid>
          {data.products.map((p) => <ProductCard key={p._id} product={p} />)}
        </ProductGrid>
      )}
    </section>
  );
}

export function ProductGrid({ children, cols = 4 }: { children: React.ReactNode; cols?: 3 | 4 }) {
  return (
    <div className={`grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
      {children}
    </div>
  );
}

export function CardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[4/5] bg-sand rounded-2xl" />
      <div className="mt-4 space-y-2">
        <div className="h-3 bg-sand rounded w-1/3" />
        <div className="h-4 bg-sand rounded w-3/4" />
        <div className="h-4 bg-sand rounded w-1/4" />
      </div>
    </div>
  );
}

export function ProductsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <section className="max-w-7xl mx-auto px-6 py-14">
      <div className="h-9 w-56 bg-sand rounded mb-9 animate-pulse" />
      <ProductGrid>
        {Array.from({ length: count }).map((_, i) => <CardSkeleton key={i} />)}
      </ProductGrid>
    </section>
  );
}