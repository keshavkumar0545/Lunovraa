import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-stone-900 text-stone-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <h3 className="text-white text-2xl font-serif font-bold mb-3">DecorNest</h3>
          <p className="text-sm leading-relaxed">
            Beautiful home decor, handpicked for you and delivered to your door.
          </p>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">Shop</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/products" className="hover:text-white">All Products</Link></li>
            <li><Link href="/products?sort=newest" className="hover:text-white">New Arrivals</Link></li>
            <li><Link href="/cart" className="hover:text-white">Cart</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">My Account</h4>
          <ul className="space-y-2 text-sm">
            <li><Link href="/login" className="hover:text-white">Login</Link></li>
            <li><Link href="/register" className="hover:text-white">Register</Link></li>
            <li><Link href="/orders" className="hover:text-white">My Orders</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-white font-semibold mb-3">Contact</h4>
          <ul className="space-y-2 text-sm">
            <li>📧 support@decornest.com</li>
            <li>📞 +91 98765 43210</li>
            <li>🕘 Mon–Sat, 10am–7pm</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-stone-800">
        <div className="max-w-7xl mx-auto px-4 py-4 flex flex-col sm:flex-row justify-between items-center gap-2 text-sm">
          <p>© 2026 DecorNest. All rights reserved.</p>
          <p>🚚 Free delivery · 📱 Secure UPI payments via Razorpay</p>
        </div>
      </div>
    </footer>
  );
}