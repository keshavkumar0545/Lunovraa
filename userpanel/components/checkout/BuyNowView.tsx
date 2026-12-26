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
    <div className="max-w-7xl mx-auto px-6 py-8">
      <nav className="text-xs text-stone-500 mb-6 tracking-wide">
        <Link href="/" className="hover:text-ink">Home</Link> <span className="mx-1.5">/</span>
        <Link href={`/product/${id}`} className="hover:text-ink">{product.name}</Link> <span className="mx-1.5">/</span>
        <span className="text-ink">Buy Now</span>
      </nav>

      {/* Steps */}
      <div className="flex items-center gap-3 text-sm mb-10">
        <StepDot n={1} label="Review" active />
        <span className={`flex-1 max-w-24 h-px ${step === "checkout" ? "bg-ink" : "bg-linen"}`} />
        <StepDot n={2} label="Address & Payment" active={step === "checkout"} />
      </div>

      {/* Step 1: full product details + total + Buy button */}
      <div className="grid lg:grid-cols-2 gap-10 lg:gap-16">
        <ImageGallery images={product.images} name={product.name} />

        <div className="space-y-8">
          <ProductInfo product={product} />

          <div className="card p-7">
            <h2 className="font-display text-2xl font-semibold mb-5">Price details</h2>
            {outOfStock ? (
              <p className="bg-sand text-stone-600 rounded-xl px-5 py-4 text-center">This piece is currently sold out</p>
            ) : (
              <>
                <div className="flex items-center gap-4 mb-6">
                  <span className="text-sm text-stone-600">Quantity</span>
                  <QtySelector qty={qty} max={maxQty} onChange={setQty} />
                </div>
                <PriceSummary itemsPrice={product.price * qty} itemCount={qty} />
                <button onClick={handleBuy} className="btn-primary w-full mt-7 !py-4 text-[15px]">
                  {step === "checkout" ? "Continue to Address & Payment ↓" : "Buy Now"}
                </button>
                {ready && !user && <p className="text-xs text-stone-500 text-center mt-3">You will be asked to login or register first.</p>}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Step 2: address + UPI payment */}
      {step === "checkout" && !outOfStock && (
        <div ref={checkoutRef} className="mt-16 pt-10 border-t border-linen scroll-mt-32">
          <h2 className="font-display text-4xl font-semibold mb-8">Complete your order</h2>
          <CheckoutForm
            lines={[{ productId: product._id, name: product.name, image: product.images?.[0]?.url, price: product.price, qty }]}
            redirectAfterLogin={returnUrl}
          />
        </div>
      )}
    </div>
  );
}

function StepDot({ n, label, active }: { n: number; label: string; active?: boolean }) {
  return (
    <span className={`flex items-center gap-2 ${active ? "text-ink" : "text-stone-400"}`}>
      <span className={`w-7 h-7 rounded-full text-xs flex items-center justify-center ${active ? "bg-ink text-ivory" : "bg-sand"}`}>{n}</span>
      {label}
    </span>
  );
}
