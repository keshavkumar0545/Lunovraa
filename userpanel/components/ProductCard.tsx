"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import Icon from "./Icons";
import { Product, discountPercent, formatPrice, PLACEHOLDER_IMG } from "@/lib/api";
import { addToCart } from "@/lib/cart";

export default function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const [added, setAdded] = useState(false);

  const discount = discountPercent(product);
  const image = product.images?.[0]?.url || PLACEHOLDER_IMG;
  const hoverImage = product.images?.[1]?.url;
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= 5;
  const id = product.slug || product._id;

  const handleAddToCart = () => {
    addToCart(product);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="group flex flex-col">
      <div className="relative overflow-hidden rounded-2xl bg-sand aspect-[4/5]">
        <Link href={`/product/${id}`} className="block w-full h-full">
          <img
            src={image}
            alt={product.name}
            className={`w-full h-full object-cover transition duration-700 group-hover:scale-105 ${hoverImage ? "group-hover:opacity-0" : ""}`}
          />
          {hoverImage && (
            <img src={hoverImage} alt="" className="absolute inset-0 w-full h-full object-cover opacity-0 transition duration-700 group-hover:opacity-100 group-hover:scale-105" />
          )}
        </Link>

        <div className="absolute top-3 left-3 flex flex-col gap-1.5">
          {discount > 0 && <span className="bg-ink text-ivory text-[11px] font-medium tracking-wide px-2.5 py-1 rounded-full">−{discount}%</span>}
          {lowStock && <span className="bg-white/90 text-brass-700 text-[11px] font-medium px-2.5 py-1 rounded-full">Only {product.stock} left</span>}
        </div>

        {outOfStock ? (
          <span className="absolute inset-0 bg-ivory/70 flex items-center justify-center font-display text-xl">Sold out</span>
        ) : (
          /* Quick actions: always visible on phones, slide up on hover on computers */
          <div className="absolute inset-x-3 bottom-3 grid grid-cols-2 gap-2 lg:translate-y-[130%] lg:group-hover:translate-y-0 transition duration-300">
            <button onClick={handleAddToCart} className="bg-white/95 backdrop-blur text-ink text-[13px] font-medium py-2.5 rounded-full hover:bg-white flex items-center justify-center gap-1.5">
              {added ? <><Icon name="check" className="w-4 h-4" /> Added</> : <><Icon name="bag" className="w-4 h-4" /> Add</>}
            </button>
            <button onClick={() => router.push(`/buy/${id}`)} className="bg-ink text-ivory text-[13px] font-medium py-2.5 rounded-full hover:bg-brass-700">
              Buy Now
            </button>
          </div>
        )}
      </div>

      <div className="pt-4 px-1">
        {product.category && <p className="text-[11px] uppercase tracking-[0.2em] text-stone-500">{product.category.name}</p>}
        <Link href={`/product/${id}`}>
          <h3 className="font-display text-xl leading-snug font-semibold line-clamp-2 mt-1 hover:text-brass-700">{product.name}</h3>
        </Link>
        <div className="flex items-baseline gap-2 mt-1.5">
          <span className="font-medium">{formatPrice(product.price)}</span>
          {discount > 0 && <span className="text-sm text-stone-400 line-through">{formatPrice(product.oldPrice!)}</span>}
          {!!product.rating && <span className="ml-auto text-xs text-stone-500">★ {product.rating}</span>}
        </div>
      </div>
    </div>
  );
}