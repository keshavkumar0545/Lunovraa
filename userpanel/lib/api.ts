export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const PLACEHOLDER_IMG = "https://placehold.co/600x600?text=LUNOVRA";

// image = photo uploaded for the category in the admin panel; productCount = how many products it has
export type Category = { _id: string; name: string; slug: string; icon?: string; image?: { url?: string }; productCount?: number };

// Only categories that have products are shown on the website
export const withProducts = (categories: Category[]) => categories.filter((c) => (c.productCount ?? 0) > 0);

export type Product = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  oldPrice?: number;
  stock: number;
  images: { url: string; public_id: string }[];
  category?: { _id: string; name: string; slug: string };
  material?: string;
  dimensions?: string;
  color?: string;
  rating?: number;
  isFeatured?: boolean;
};

export type ProductList = { products: Product[]; page: number; pages: number; total: number };

export type User = { _id: string; name: string; email: string; phone?: string; role: string; token: string };

export type Address = { fullName: string; phone: string; street: string; city: string; state: string; pincode: string };

export type OrderStatus = "Pending" | "Confirmed" | "Shipped" | "Out for Delivery" | "Delivered" | "Cancelled";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded";
// A cancellation or return the customer asked for. The store approves or rejects it.
export type OrderRequest = {
  kind: "Cancel" | "Return";
  status: "Pending" | "Processing" | "Approved" | "Rejected";
  reason: string;
  details?: string;
  requestedAt: string;
  decidedAt?: string;
  adminNote?: string;
  refundAmount?: number;
};

export type Order = {
  _id: string;
  user: string | { _id: string; name: string; email: string; phone?: string };
  items: { product: string; name: string; image?: string; price: number; qty: number }[];
  shippingAddress: Address;
  itemsPrice: number;
  deliveryCharge: number;
  totalPrice: number;
  paymentMethod: "COD" | "UPI"; // new orders are always UPI ("COD" only on old orders)
  paymentStatus: PaymentStatus;
  payment?: { gatewayOrderId?: string; paymentId?: string; mode?: string; vpa?: string; error?: string; paidAt?: string; refundId?: string; refundedAt?: string };
  status: OrderStatus;
  statusHistory: { status: string; note?: string; date: string }[];
  request?: OrderRequest;
  createdAt: string;
};

// Calls the backend. In the browser it adds the logged-in user's token.
export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("token");
    if (token) headers.set("Authorization", `Bearer ${token}`);
  }
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { cache: "no-store", ...options, headers });
  } catch {
    throw new Error("Cannot connect to server. Is the backend running?");
  }
  const data = await res.json().catch(() => ({}));

  if (res.status === 401 && typeof window !== "undefined" && localStorage.getItem("token")) {
    window.dispatchEvent(new Event("auth:expired"));
  }
  if (!res.ok) throw new Error(data.message || `Request failed (${res.status})`);
  return data as T;
}

// For server components: return a fallback instead of crashing when the backend is down
export async function getData<T>(path: string, fallback: T): Promise<T> {
  try {
    return await api<T>(path);
  } catch {
    return fallback;
  }
}

export const discountPercent = (p: { price: number; oldPrice?: number }) =>
  p.oldPrice && p.oldPrice > p.price ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100) : 0;

export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const formatDate = (d: string) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const shortId = (id: string) => `#${id.slice(-8).toUpperCase()}`;
