"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import Icon from "@/components/Icons";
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
    <div className="max-w-4xl mx-auto px-6 py-12">
      <p className="eyebrow mb-2">Your account</p>
      <h1 className="font-display text-5xl font-semibold mb-10">My Orders</h1>

      {!user ? (
        <LoginPrompt message="Please login to see your orders." redirect="/orders" />
      ) : error ? (
        <p className="bg-rose-50 border border-rose-200 text-rose-700 rounded-xl px-4 py-3">{error}</p>
      ) : orders === null ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-36 bg-sand rounded-2xl animate-pulse" />)}
        </div>
      ) : orders.length === 0 ? (
        <div className="card p-14 text-center">
          <span className="w-16 h-16 rounded-full bg-sand text-brass-600 flex items-center justify-center mx-auto mb-5">
            <Icon name="box" className="w-7 h-7" />
          </span>
          <p className="font-display text-2xl font-semibold mb-2">No orders yet</p>
          <p className="text-stone-500 mb-7">When you place an order, you can track it here.</p>
          <Link href="/products" className="btn-primary">Start shopping</Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Link key={order._id} href={`/orders/${order._id}`} className="block card overflow-hidden hover:shadow-md hover:border-brass-200 transition">
              <div className="bg-sand/60 px-6 py-3.5 flex flex-wrap justify-between items-center gap-3 text-sm border-b border-linen">
                <div className="flex flex-wrap gap-x-6 gap-y-1">
                  <span><span className="text-stone-500">Order </span><span className="font-medium">{shortId(order._id)}</span></span>
                  <span className="text-stone-500">{formatDate(order.createdAt)}</span>
                </div>
                <div className="flex gap-2">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>
              <div className="px-6 py-5 flex items-center gap-5">
                <div className="flex -space-x-4">
                  {order.items.slice(0, 3).map((item, i) => (
                    <img key={i} src={item.image || PLACEHOLDER_IMG} alt="" className="w-16 h-16 rounded-xl object-cover border-2 border-white bg-sand" />
                  ))}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="line-clamp-1">{order.items.map((i) => i.name).join(", ")}</p>
                  <p className="text-sm text-stone-500 mt-0.5">
                    {order.items.reduce((s, i) => s + i.qty, 0)} item(s) · {order.paymentMethod === "COD" ? "Cash on Delivery" : "Paid by UPI"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-display text-2xl font-semibold">{formatPrice(order.totalPrice)}</p>
                  <p className="text-sm text-brass-700 inline-flex items-center gap-1">Track <Icon name="arrow" className="w-3.5 h-3.5" /></p>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
