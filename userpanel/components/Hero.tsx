import Link from "next/link";

export default function Hero() {
  return (
    <section className="bg-gradient-to-r from-stone-100 to-amber-50">
      <div className="max-w-7xl mx-auto px-4 py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <p className="uppercase tracking-widest text-sm text-amber-700 mb-3">New Collection 2026</p>
          <h1 className="text-4xl md:text-6xl font-serif font-bold text-stone-900 leading-tight mb-5">
            Make Your Home <span className="text-amber-700">Beautiful</span>
          </h1>
          <p className="text-stone-600 text-lg mb-8">
            Handpicked decor pieces — lamps, vases, wall art and more — to give every corner of your home a warm, stylish look.
          </p>
          <div className="flex gap-4">
            <Link href="/#shop" className="bg-amber-700 text-white font-semibold px-7 py-3 rounded-lg hover:bg-amber-800">
              Shop Now
            </Link>
            <Link href="/products?sort=newest" className="border-2 border-amber-700 text-amber-700 font-semibold px-7 py-3 rounded-lg hover:bg-amber-50">
              New Arrivals
            </Link>
          </div>
        </div>
        <img
          src="https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=900"
          alt="Living room decor"
          className="rounded-3xl shadow-2xl w-full h-96 object-cover"
        />
      </div>
    </section>
  );
}