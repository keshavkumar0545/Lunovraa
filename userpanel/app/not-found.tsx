import Link from "next/link";

export default function NotFound() {
  return (
    <div className="text-center py-24 px-4">
      <div className="text-6xl mb-4">🪴</div>
      <h1 className="text-3xl font-serif font-bold text-stone-900 mb-2">Page not found</h1>
      <p className="text-stone-500 mb-6">The page or product you are looking for doesn&apos;t exist.</p>
      <Link href="/" className="bg-amber-700 text-white font-semibold px-8 py-3 rounded-lg hover:bg-amber-800">
        Go Home
      </Link>
    </div>
  );
}