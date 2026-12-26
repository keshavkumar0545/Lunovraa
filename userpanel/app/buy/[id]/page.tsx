import { notFound } from "next/navigation";
import { Suspense } from "react";
import BuyNowView from "@/components/checkout/BuyNowView";
import { getData, Product } from "@/lib/api";

// Opens when the customer clicks "Buy Now"
export default function BuyPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-center py-24 text-stone-500">Loading...</p>}>
      <BuyLoader params={params} />
    </Suspense>
  );
}

async function BuyLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getData<Product | null>(`/api/products/${id}`, null);
  if (!product) notFound();
  return <BuyNowView product={product} />;
}
