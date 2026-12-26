import { Suspense } from "react";
import OrderDetail from "@/components/orders/OrderDetail";

// Order tracking page: /orders/<orderId>
export default function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<p className="text-center py-24 text-stone-500">Loading order...</p>}>
      <OrderLoader params={params} />
    </Suspense>
  );
}

async function OrderLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetail id={id} />;
}
