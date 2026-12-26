"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Product, discountPercent, formatPrice, PLACEHOLDER_IMG } from "@/lib/api";
import { addToCart } from "@/lib/cart";
import { productHref } from "@/lib/nav";

// Product card with "Buy Now" and "Add to Cart" (same look as the LUNOVRA demo)
export default function ProductCard({ product }: { product: Product }) {
  const router = useRouter();
  const discount = discountPercent(product);
  const image = product.images?.[0]?.url || PLACEHOLDER_IMG;
  const soldOut = product.stock <= 0;
  const href = productHref(product);

  return (
    <article className="lv-card">
      <Link href={href} className="lv-card-media">
        {discount > 0 && <span className="lv-badge">{discount}% OFF</span>}
        <img src={image} alt={product.name} loading="lazy" />
        {soldOut && <span className="lv-card-soldout">Sold out</span>}
      </Link>
      <h3 className="lv-card-title"><Link href={href}>{product.name}</Link></h3>
      <p className="lv-price">
        <span className="lv-now">{formatPrice(product.price)}</span>
        {discount > 0 && <s>{formatPrice(product.oldPrice!)}</s>}
      </p>
      <div className="lv-card-buttons">
        <button className="lv-card-buy" disabled={soldOut} onClick={() => router.push(`/buy/${product.slug || product._id}`)}>
          Buy Now
        </button>
        <button className="lv-card-cart" disabled={soldOut} onClick={() => addToCart(product)}>
          {soldOut ? "Sold out" : "Add to Cart"}
        </button>
      </div>
    </article>
  );
}
