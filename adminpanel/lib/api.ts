export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
export const PLACEHOLDER_IMG = "https://placehold.co/600x600?text=DecorNest";

export type Category = { _id: string; name: string; slug: string; icon?: string; image?: { url: string }; productCount?: number };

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
export type RequestKind = "Cancel" | "Return";
export type RequestStatus = "Pending" | "Processing" | "Approved" | "Rejected";
// A customer's cancellation or return request, waiting for the admin's decision
export type OrderRequest = {
  kind: RequestKind;
  status: RequestStatus;
  reason: string;
  details?: string;
  requestedAt: string;
  decidedAt?: string;
  adminNote?: string;
  refundAmount?: number;
};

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
  payment?: { gatewayOrderId?: string; paymentId?: string; mode?: string; vpa?: string; error?: string; paidAt?: string; refundId?: string; refundedAt?: string };
  status: OrderStatus;
  statusHistory: { status: string; note?: string; date: string }[];
  request?: OrderRequest;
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

// Numbers for the dashboard (GET /api/orders/stats)
export type DashboardStats = {
  revenue: { total: number; today: number; last30Days: number };
  orders: { total: number; today: number; paid: number; byStatus: Record<OrderStatus, number> };
  customers: { total: number; last30Days: number };
  products: { total: number; lowStock: number; outOfStock: number };
  openRequests?: number; // cancel / return requests waiting for approval
  last7Days: { date: string; revenue: number; orders: number }[];
  lowStockProducts: { _id: string; name: string; stock: number; price: number; image?: string }[];
  recentOrders: Order[];
};

export const customerOf = (o: Order) => (o.user && typeof o.user === "object" ? o.user : null);

export const formatPrice = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const formatDate = (d: string) =>
  new Date(d).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export const shortId = (id: string) => `#${id.slice(-8).toUpperCase()}`;
