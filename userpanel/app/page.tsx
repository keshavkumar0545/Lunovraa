import Link from "next/link";
import { Suspense } from "react";
import Hero from "@/components/Hero";
import HomeShop, { HomeShopSkeleton } from "@/components/HomeShop";
import ProductSection, { ProductsSkeleton } from "@/components/ProductSection";

type Search = Record<string, string | string[] | undefined>;

export default function HomePage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <>
      <Hero />

      {/* All products + category filter */}
      <Suspense fallback={<HomeShopSkeleton />}>
        <HomeShop searchParams={searchParams} />
      </Suspense>

      <Suspense fallback={<ProductsSkeleton />}>
        <ProductSection title="Trending Decor" query="featured=true&limit=8" hideIfEmpty />
      </Suspense>

      <section className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-amber-800 rounded-3xl p-8 md:p-12 flex flex-col md:flex-row justify-between items-center gap-6 text-white">
          <div>
            <h2 className="text-3xl font-serif font-bold">Pay Your Way</h2>
            <p className="text-amber-100 mt-2">Cash on Delivery or instant UPI payment — just ₹40 delivery on every order.</p>
          </div>
          <Link href="/#shop" className="bg-white text-amber-800 font-semibold px-7 py-3 rounded-lg hover:bg-amber-50">
            Start Shopping
          </Link>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
        {[
          ["🚚", "Flat ₹40 Delivery", "On every order"],
          ["💵", "Cash on Delivery", "Pay when it arrives"],
          ["📱", "UPI Payments", "Secure checkout via PayU"],
          ["📦", "Track Orders", "See your order status anytime"],
        ].map(([icon, title, text]) => (
          <div key={title} className="bg-white rounded-2xl p-6 shadow-sm">
            <div className="text-3xl mb-2">{icon}</div>
            <h3 className="font-semibold text-stone-800">{title}</h3>
            <p className="text-sm text-stone-500">{text}</p>
          </div>
        ))}
      </section>
    </>
  );
}