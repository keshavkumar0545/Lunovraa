import Link from "next/link";
import ProductCard from "./ProductCard";
import { products } from "@/data/products";

export default function FeaturedProducts({ title = "Featured Products", limit = 8 }) {
  return (
    <section className="max-w-7xl mx-auto px-4 py-12">
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-3xl font-serif font-bold text-stone-900">{title}</h2>
        <Link href="/products" className="text-amber-700 font-medium hover:underline">View All →</Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {products.slice(0, limit).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </section>
  );
}