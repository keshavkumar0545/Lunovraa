import Link from "next/link";
import Icon, { Logo } from "./Icons";
import { fullAddress, POLICY_LINKS, SITE } from "@/lib/site";

export default function Footer() {
  return (
    <footer className="bg-ink text-stone-300 mt-20">
      {/* Trust strip */}
      <div className="border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-sm">
          {[
            ["truck", "Free Delivery", "On every order, across India"],
            ["upi", "UPI Payments", "GPay, PhonePe, Paytm & more"],
            ["shield", "Secure Checkout", "Payments protected by Razorpay"],
            ["refresh", "Easy Cancellation", "Full refund before dispatch"],
          ].map(([icon, title, text]) => (
            <div key={title} className="flex items-start gap-3">
              <Icon name={icon as "truck"} className="w-6 h-6 text-brass-300 shrink-0" />
              <div>
                <p className="text-ivory font-medium">{title}</p>
                <p className="text-stone-400 text-xs mt-0.5">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-14 grid gap-10 md:grid-cols-12">
        <div className="md:col-span-4">
          <Logo light />
          <p className="font-display italic text-xl text-brass-300 mt-6">{SITE.tagline}</p>
          <p className="text-sm leading-relaxed mt-3 max-w-xs text-stone-400">{SITE.description}</p>
        </div>

        <div className="md:col-span-2">
          <h4 className="eyebrow !text-brass-300 mb-4">Shop</h4>
          <ul className="space-y-2.5 text-sm">
            <li><Link href="/products" className="hover:text-ivory">All Products</Link></li>
            <li><Link href="/products?sort=newest" className="hover:text-ivory">New Arrivals</Link></li>
            <li><Link href="/cart" className="hover:text-ivory">Cart</Link></li>
            <li><Link href="/orders" className="hover:text-ivory">Track Order</Link></li>
          </ul>
        </div>

        <div className="md:col-span-2">
          <h4 className="eyebrow !text-brass-300 mb-4">Help</h4>
          <ul className="space-y-2.5 text-sm">
            {POLICY_LINKS.map((l) => (
              <li key={l.href}><Link href={l.href} className="hover:text-ivory">{l.label}</Link></li>
            ))}
          </ul>
        </div>

        <div className="md:col-span-4">
          <h4 className="eyebrow !text-brass-300 mb-4">Get in touch</h4>
          <ul className="space-y-3 text-sm">
            <li className="flex gap-3"><Icon name="pin" className="w-4 h-4 mt-0.5 shrink-0 text-brass-300" /><span>{fullAddress()}</span></li>
            <li className="flex gap-3"><Icon name="mail" className="w-4 h-4 mt-0.5 shrink-0 text-brass-300" /><a href={`mailto:${SITE.email}`} className="hover:text-ivory">{SITE.email}</a></li>
            <li className="flex gap-3"><Icon name="phone" className="w-4 h-4 mt-0.5 shrink-0 text-brass-300" /><a href={`tel:${SITE.phone.replace(/\s/g, "")}`} className="hover:text-ivory">{SITE.phone}</a></li>
            <li className="flex gap-3"><Icon name="clock" className="w-4 h-4 mt-0.5 shrink-0 text-brass-300" /><span>{SITE.hours}</span></li>
            <li className="flex gap-3"><Icon name="heart" className="w-4 h-4 mt-0.5 shrink-0 text-brass-300" /><a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noreferrer" className="hover:text-ivory">@{SITE.instagram}</a></li>
            <li className="pt-2 text-xs text-stone-400">Dealer, wholesale &amp; export: <a href={`tel:${SITE.tradePhone.replace(/\s/g, "")}`} className="text-stone-300 hover:text-ivory">{SITE.tradePhone}</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-5 flex flex-col md:flex-row justify-between gap-2 text-xs text-stone-500">
          <p>© 2026 {SITE.name}. Owned &amp; operated by {SITE.legalName} ({SITE.constitution}).</p>
          <p>GSTIN: {SITE.gstin}</p>
        </div>
      </div>
    </footer>
  );
}