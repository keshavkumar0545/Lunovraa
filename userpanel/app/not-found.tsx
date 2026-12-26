import Link from "next/link";

export default function NotFound() {
  return (
    <div className="text-center py-28 px-6">
      <p className="font-display text-8xl font-semibold text-linen">404</p>
      <h1 className="font-display text-4xl font-semibold mt-2 mb-3">Page not found</h1>
      <p className="text-stone-500 mb-8">The page or product you are looking for doesn&apos;t exist.</p>
      <div className="flex justify-center gap-3">
        <Link href="/" className="btn-primary">Go Home</Link>
        <Link href="/products" className="btn-outline">Shop All</Link>
      </div>
    </div>
  );
}
