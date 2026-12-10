"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Product, discountPercent, formatPrice, PLACEHOLDER_IMG } from "@/lib/api";
import { addToCart } from "@/lib/cart";

export default function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const [added, setAdded] = useState(false);

  const discount = discountPercent(product);
  const image = product.images?.[0]?.url || PLACEHOLDER_IMG;
  const outOfStock = product.stock <= 0;
  const id = product.slug || product._id;

  const handleAddToCart = () => {
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm overflow-hidden hover:shadow-xl transition group flex flex-col">
      <Link href={`/product/${id}`} className="block relative overflow-hidden">
        <img src={image} alt={product.name} className="w-full h-60 object-cover group-hover:scale-105 transition duration-500" />
        {discount > 0 && (
          <span className="absolute top-3 left-3 bg-rose-600 text-white text-xs font-semibold px-2 py-1 rounded">
            {discount}% OFF
          </span>
        )}
        {outOfStock && (
          <span className="absolute inset-0 bg-white/60 flex items-center justify-center font-semibold text-stone-700">
            Out of Stock
          </span>
        )}
      </Link>

      <div className="p-4 flex flex-col flex-1">
        {product.category && <p className="text-xs uppercase tracking-wide text-amber-700">{product.category.name}</p>}
        <Link href={`/product/${id}`}>
          <h3 className="font-semibold text-stone-800 line-clamp-2 hover:text-amber-700 mt-1">{product.name}</h3>
        </Link>
        {!!product.rating && <p className="text-sm text-yellow-500 my-1">⭐ {product.rating}</p>}

        <div className="flex items-center gap-2 mb-4 mt-1">
          <span className="text-lg font-bold text-stone-900">{formatPrice(product.price)}</span>
          {discount > 0 && <span className="text-sm text-stone-400 line-through">{formatPrice(product.oldPrice!)}</span>}
        </div>

        <div className="mt-auto grid grid-cols-2 gap-2">
          <button
            onClick={handleAddToCart}
            disabled={outOfStock}
            className="border-2 border-amber-700 text-amber-700 font-medium py-2 rounded-lg hover:bg-amber-50 text-sm disabled:opacity-50"
          >
            {added ? "✓ Added" : "Add to Cart"}
          </button>
          <button
            onClick={() => router.push(`/buy/${id}`)}
            disabled={outOfStock}
            className="bg-amber-700 text-white font-medium py-2 rounded-lg hover:bg-amber-800 text-sm disabled:opacity-50"
          >
            Buy Now
          </button>
        </div>
      </div>
    </div>
  );
}