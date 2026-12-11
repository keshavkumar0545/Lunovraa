"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import LoginPrompt from "@/components/LoginPrompt";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/orders/StatusBadge";
import { useAuth } from "@/context/AuthContext";
import { api, formatDate, formatPrice, Order, PLACEHOLDER_IMG, shortId } from "@/lib/api";

export default function OrdersPage() {
  const { user, ready } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) return;
    api<Order[]>("/api/orders/my")
      .then(setOrders)
      .catch((err) => setError(err.message));
  }, [user]);

  if (!ready) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-10">
      <h1 className="text-3xl font-serif font-bold text-stone-900 mb-8">My Orders</h1>

      {!user ? (
        <LoginPrompt message="Please login to see your orders." redirect="/orders" />
      ) : error ? (
        <p className="bg-rose-50 text-rose-700 rounded-lg px-4 py-3">{error}</p>
      ) : orders === null ? (
        <p className="text-stone-500">Loading orders...</p>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center">
          <div className="text-5xl mb-3">📦</div>
          <p className="text-stone-600 mb-4">You haven&apos;t placed any orders yet.</p>
          <Link href="/products" className="text-amber-700 font-medium hover:underline">Start shopping →</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link
              key={order._id}
              href={`/orders/${order._id}`}
              className="block bg-white rounded-2xl shadow-sm hover:shadow-md transition overflow-hidden"
            >
              <div className="bg-stone-50 px-5 py-3 flex flex-wrap justify-between items-center gap-2 text-sm">
                <div>
                  <span className="font-semibold text-stone-800">Order {shortId(order._id)}</span>
                  <span className="text-stone-500"> · {formatDate(order.createdAt)}</span>
                </div>
                <div className="flex gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>
              <div className="px-5 py-4 flex items-center gap-4">
                <div className="flex -space-x-3">
                  {order.items.slice(0, 3).map((item, i) => (
                    <img key={i} src={item.image || PLACEHOLDER_IMG} alt="" className="w-14 h-14 rounded-lg object-cover border-2 border-white" />
                  ))}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-stone-800 line-clamp-1">
                    {order.items.map((i) => i.name).join(", ")}
                  </p>
                  <p className="text-sm text-stone-500">
                    {order.paymentMethod === "COD" ? "Cash on Delivery" : "Paid by UPI"} · {order.items.reduce((s, i) => s + i.qty, 0)} item(s)
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-stone-900">{formatPrice(order.totalPrice)}</p>
                  <p className="text-sm text-amber-700">Track →</p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}