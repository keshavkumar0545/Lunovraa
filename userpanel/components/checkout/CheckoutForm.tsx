"use client";
import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import LoginPrompt from "@/components/LoginPrompt";
import PriceSummary from "./PriceSummary";
import { Address, formatPrice, PLACEHOLDER_IMG, User } from "@/lib/api";
import { parseJSON } from "@/lib/storage";
import { payWithRazorpay } from "@/lib/razorpay";

export type CheckoutLine = { productId: string; name: string; image?: string; price: number; qty: number };

type Props = {
  lines: CheckoutLine[];
  redirectAfterLogin: string; // where to come back after login
  onOrderPlaced?: (orderId: string) => void; // called only after the payment is confirmed
};

const ADDRESS_KEY = "decornest_address";
const emptyAddress: Address = { fullName: "", phone: "", street: "", city: "", state: "", pincode: "" };

const inputClass =
  "w-full border border-stone-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-amber-600";

export default function CheckoutForm(props: Props) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <LoginPrompt message="Please login or create an account to place your order." redirect={props.redirectAfterLogin} />;
  return <CheckoutFormInner {...props} user={user} />;
}

function CheckoutFormInner({ lines, onOrderPlaced, user }: Props & { user: User }) {
  const router = useRouter();
  // Fill the address from the last order, or from the user's account
  const [address, setAddress] = useState<Address>(() => ({
    ...emptyAddress,
    fullName: user.name,
    phone: user.phone || "",
    ...parseJSON<Partial<Address>>(localStorage.getItem(ADDRESS_KEY), {}),
  }));
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [paying, setPaying] = useState(false);

  const itemsPrice = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = itemsPrice; // free delivery

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setAddress((a) => ({ ...a, [e.target.name]: e.target.value }));

  const pay = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    if (!/^[6-9]\d{9}$/.test(address.phone)) return setError("Enter a valid 10-digit mobile number");
    if (!/^\d{6}$/.test(address.pincode)) return setError("Enter a valid 6-digit pincode");
    if (lines.length === 0) return setError("No products to order");

    setPaying(true);
    localStorage.setItem(ADDRESS_KEY, JSON.stringify(address));
    try {
      const result = await payWithRazorpay(
        lines.map((l) => ({ productId: l.productId, qty: l.qty })),
        address
      );
      if (result.status === "paid") {
        onOrderPlaced?.(result.orderId);
        router.push(`/orders/${result.orderId}?payment=success`);
        return; // keep the button disabled while the order page opens
      }
      if (result.status === "pending") {
        onOrderPlaced?.("");
        setInfo(result.message);
        setTimeout(() => router.push("/orders"), 2500);
        return;
      }
      setError(result.message); // cancelled or failed: nothing was ordered
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not start payment");
    }
    setPaying(false);
  };

  return (
    <form onSubmit={pay} className="grid lg:grid-cols-[1fr_380px] gap-8">
      <div className="space-y-6">
        {/* Address */}
        <section className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-stone-900 mb-4">1. Delivery Address</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <input name="fullName" required placeholder="Full Name" value={address.fullName} onChange={handleChange} className={inputClass} />
            <input name="phone" required inputMode="numeric" maxLength={10} placeholder="Mobile Number" value={address.phone} onChange={handleChange} className={inputClass} />
            <textarea name="street" required rows={2} placeholder="House no., Building, Street, Area" value={address.street} onChange={handleChange} className={`${inputClass} sm:col-span-2`} />
            <input name="city" required placeholder="City" value={address.city} onChange={handleChange} className={inputClass} />
            <input name="state" required placeholder="State" value={address.state} onChange={handleChange} className={inputClass} />
            <input name="pincode" required inputMode="numeric" maxLength={6} placeholder="Pincode" value={address.pincode} onChange={handleChange} className={inputClass} />
          </div>
        </section>

        {/* Payment (UPI only) */}
        <section className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-stone-900 mb-4">2. Payment</h2>
          <div className="flex items-start gap-4 rounded-xl p-4 border-2 border-amber-700 bg-amber-50">
            <span className="text-3xl">📱</span>
            <div>
              <p className="font-semibold text-stone-800">UPI — Google Pay, PhonePe, Paytm, BHIM &amp; more</p>
              <p className="text-sm text-stone-600 mt-1">
                On a computer, scan the QR code with any UPI app. On a phone, tap your UPI app to pay.
              </p>
              <p className="text-xs text-stone-500 mt-2">🔒 Payments are processed securely by Razorpay. Your order is placed only after the payment is successful.</p>
            </div>
          </div>
        </section>
      </div>

      {/* Summary */}
      <aside className="bg-white rounded-2xl shadow-sm p-6 h-fit lg:sticky lg:top-28">
        <h2 className="text-lg font-semibold text-stone-900 mb-4">3. Order Summary</h2>
        <div className="space-y-3 max-h-64 overflow-y-auto mb-4">
          {lines.map((l) => (
            <div key={l.productId} className="flex gap-3">
              <img src={l.image || PLACEHOLDER_IMG} alt="" className="w-14 h-14 rounded-lg object-cover" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-stone-800 line-clamp-1">{l.name}</p>
                <p className="text-xs text-stone-500">Qty: {l.qty} × {formatPrice(l.price)}</p>
              </div>
              <p className="text-sm font-medium">{formatPrice(l.price * l.qty)}</p>
            </div>
          ))}
        </div>

        <PriceSummary itemsPrice={itemsPrice} itemCount={itemCount} />

        {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-lg px-4 py-3 mt-4">{error}</p>}
        {info && <p className="bg-emerald-50 text-emerald-800 text-sm rounded-lg px-4 py-3 mt-4">{info}</p>}

        <button
          disabled={paying || lines.length === 0}
          className="w-full bg-amber-700 text-white font-semibold py-3.5 rounded-lg hover:bg-amber-800 mt-6 disabled:opacity-60"
        >
          {paying ? "Waiting for payment..." : `Pay ${formatPrice(total)} with UPI`}
        </button>
        <p className="text-xs text-stone-500 text-center mt-3">A secure Razorpay window will open. No money is taken if you close it.</p>
      </aside>
    </form>
  );
}