"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import ImageGallery from "@/components/ImageGallery";
import ProductInfo from "@/components/ProductInfo";
import CheckoutForm from "./CheckoutForm";
import PriceSummary from "./PriceSummary";
import QtySelector from "./QtySelector";
import { Product } from "@/lib/api";

export default function BuyNowView({ product }: { product: Product }) {
  const router = useRouter();
  const params = useSearchParams();
  const { user, ready } = useAuth();
  const checkoutRef = useRef<HTMLDivElement>(null);

  const maxQty = Math.max(1, Math.min(product.stock, 20));
  const [qty, setQty] = useState(() => Math.min(Math.max(1, Number(params.get("qty")) || 1), maxQty));
  const [clickedBuy, setClickedBuy] = useState(false);
  // Show step 2 when the customer clicked Buy Now, or came back here after login
  const step = clickedBuy || params.get("step") === "checkout" ? "checkout" : "review";

  const id = product.slug || product._id;
  const returnUrl = `/buy/${id}?qty=${qty}&step=checkout`;
  const outOfStock = product.stock <= 0;

  useEffect(() => {
    if (step === "checkout") checkoutRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  const handleBuy = () => {
    if (ready && !user) {
      router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
      return;
    }
    if (step === "checkout") checkoutRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    setClickedBuy(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-10">
      <nav className="text-sm text-stone-500 mb-6">
        <Link href="/" className="hover:text-amber-700">Home</Link> /{" "}
        <Link href={`/product/${id}`} className="hover:text-amber-700">{product.name}</Link> /{" "}
        <span className="text-stone-700">Buy Now</span>
      </nav>

      {/* Steps */}
      <div className="flex items-center gap-3 text-sm mb-8">
        <span className="flex items-center gap-2 font-medium text-amber-800">
          <span className="w-7 h-7 rounded-full bg-amber-700 text-white flex items-center justify-center">1</span>
          Review Product
        </span>
        <span className="flex-1 max-w-24 h-0.5 bg-stone-300" />
        <span className={`flex items-center gap-2 font-medium ${step === "checkout" ? "text-amber-800" : "text-stone-400"}`}>
          <span className={`w-7 h-7 rounded-full flex items-center justify-center ${step === "checkout" ? "bg-amber-700 text-white" : "bg-stone-200"}`}>2</span>
          Address &amp; Payment
        </span>
      </div>

      {/* Step 1: full product details + total + Buy button */}
      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-10">
        <ImageGallery images={product.images} name={product.name} />

        <div className="space-y-8">
          <ProductInfo product={product} />

          <div className="bg-white rounded-2xl shadow-sm p-6 border border-amber-100">
            <h2 className="text-lg font-semibold text-stone-900 mb-4">Price Details</h2>
            {outOfStock ? (
              <p className="bg-stone-100 text-stone-600 rounded-lg px-4 py-3 font-medium">This product is out of stock</p>
            ) : (
              <>
                <div className="flex items-center gap-4 mb-5">
                  <span className="text-stone-700 font-medium">Quantity</span>
                  <QtySelector qty={qty} max={maxQty} onChange={setQty} />
                </div>
                <PriceSummary itemsPrice={product.price * qty} itemCount={qty} />
                <button
                  onClick={handleBuy}
                  className="w-full bg-amber-700 text-white font-semibold py-3.5 rounded-lg hover:bg-amber-800 mt-6 text-lg"
                >
                  {step === "checkout" ? "Continue to Address & Payment ↓" : "Buy Now"}
                </button>
                {ready && !user && (
                  <p className="text-xs text-stone-500 text-center mt-3">You will be asked to login or register first.</p>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Step 2: address + payment (COD / UPI) */}
      {step === "checkout" && !outOfStock && (
        <div ref={checkoutRef} className="mt-14 scroll-mt-28">
          <h2 className="text-2xl font-serif font-bold text-stone-900 mb-6">Complete Your Order</h2>
          <CheckoutForm
            lines={[{ productId: product._id, name: product.name, image: product.images?.[0]?.url, price: product.price, qty }]}
            redirectAfterLogin={returnUrl}
          />
        </div>
      )}
    </div>
  );
}