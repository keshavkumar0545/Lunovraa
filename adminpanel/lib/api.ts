export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const PLACEHOLDER_IMG = "https://placehold.co/600x600?text=DecorNest";

export type Category = { _id: string; name: string; slug: string; icon?: string };

export type Product = {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  price: number;
  oldPrice?: number | null;
  stock: number;
  images: { url: string; public_id: string }[];
  category?: { _id: string; name: string; slug: string } | null;
  material?: string;
  dimensions?: string;
  color?: string;
  isFeatured?: boolean;
  isActive?: boolean;
  createdAt?: string;
};

export type ProductList = { products: Product[]; page: number; pages: number; total: number };

export type Address = { fullName: string; phone: string; street: string; city: string; state: string; pincode: string };

export type OrderStatus = "Pending" | "Confirmed" | "Shipped" | "Out for Delivery" | "Delivered" | "Cancelled";
export type PaymentStatus = "Pending" | "Paid" | "Failed" | "Refunded";

export type Order = {
  _id: string;
  // null when the customer's account was deleted
  user: string | { _id: string; name: string; email: string; phone?: string } | null;
  items: { product: string; name: string; image?: string; price: number; qty: number }[];
  shippingAddress: Address;
  itemsPrice: number;
  deliveryCharge: number;
  totalPrice: number;
  paymentMethod: "COD" | "UPI";
  paymentStatus: PaymentStatus;
  payment?: { txnid?: string; payuId?: string; mode?: string; error?: string; paidAt?: string };
  status: OrderStatus;
  statusHistory: { status: string; note?: string; date: string }[];
  createdAt: string;
  emailSent?: boolean; // only in the reply after an admin update
};

// A registered user, as the admin sees them
export type Customer = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role: "user" | "admin";
  addresses?: (Address & { _id?: string })[];
  createdAt: string;
  updatedAt?: string;
  orderCount: number;
  totalSpent: number;
  lastOrderAt: string | null;
};

export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const formatDate = (d: string) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const shortId = (id: string) => `#${id.slice(-8).toUpperCase()}`;