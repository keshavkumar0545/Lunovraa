import Link from "next/link";
import { Category, getData } from "@/lib/api";

export default async function Categories() {
  const categories = await getData<Category[]>("/api/categories", []);
  if (categories.length === 0) return null;

  return (
    <section className="max-w-7xl mx-auto px-4 py-14">
      <h2 className="text-3xl font-serif font-bold text-stone-900 mb-8 text-center">Shop by Category</h2>
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-4">
        {categories.map((cat) => (
          <Link
            key={cat._id}
            href={`/products?category=${cat.slug}`}
            className="bg-white rounded-2xl shadow-sm p-4 text-center hover:shadow-md hover:-translate-y-1 transition"
          >
            <div className="text-4xl mb-2">{cat.icon || "🏠"}</div>
            <p className="text-sm font-medium text-stone-700">{cat.name}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CategoriesSkeleton() {
  return (
    <section className="max-w-7xl mx-auto px-4 py-14">
      <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-8 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 bg-stone-200 rounded-2xl animate-pulse" />
        ))}
      </div>
    </section>
  );
}