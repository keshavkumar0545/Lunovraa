"use client";
import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import LoginPrompt from "@/components/LoginPrompt";
import PriceSummary from "./PriceSummary";
import { api, Address, DELIVERY_CHARGE, formatPrice, Order, PLACEHOLDER_IMG, User } from "@/lib/api";
import { parseJSON } from "@/lib/storage";
import { startPayuPayment } from "@/lib/payu";

export type CheckoutLine = { productId: string; name: string; image?: string; price: number; qty: number };

type Props = {
  lines: CheckoutLine[];
  redirectAfterLogin: string; // where to come back after login
  onOrderPlaced?: (order: Order) => void;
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
  const [paymentMethod, setPaymentMethod] = useState<"COD" | "UPI">("COD");
  const [error, setError] = useState("");
  const [placing, setPlacing] = useState(false);

  const itemsPrice = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.qty, 0);
  const total = itemsPrice + DELIVERY_CHARGE;

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setAddress((a) => ({ ...a, [e.target.name]: e.target.value }));

  const placeOrder = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[6-9]\d{9}$/.test(address.phone)) return setError("Enter a valid 10-digit mobile number");
    if (!/^\d{6}$/.test(address.pincode)) return setError("Enter a valid 6-digit pincode");
    if (lines.length === 0) return setError("No products to order");

    setPlacing(true);
    let order: Order;
    try {
      order = await api<Order>("/api/orders", {
        method: "POST",
        body: JSON.stringify({
          items: lines.map((l) => ({ productId: l.productId, qty: l.qty })),
          shippingAddress: address,
          paymentMethod,
        }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not place order");
      setPlacing(false);
      return;
    }

    localStorage.setItem(ADDRESS_KEY, JSON.stringify(address));
    onOrderPlaced?.(order);

    if (paymentMethod === "COD") {
      router.push(`/orders/${order._id}?placed=1`);
      return;
    }

    // UPI → go to PayU payment page
    try {
      await startPayuPayment(order._id);
    } catch {
      router.push(`/orders/${order._id}?payment=failed`);
    }
  };

  return (
    <form onSubmit={placeOrder} className="grid lg:grid-cols-[1fr_380px] gap-8">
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

        {/* Payment */}
        <section className="bg-white rounded-2xl shadow-sm p-6">
          <h2 className="text-lg font-semibold text-stone-900 mb-4">2. Payment Method</h2>
          <div className="space-y-3">
            {[
              { value: "COD" as const, title: "💵 Cash on Delivery", desc: "Pay in cash when your order arrives" },
              { value: "UPI" as const, title: "📱 UPI Payment", desc: "Google Pay, PhonePe, Paytm, BHIM — secure payment via PayU" },
            ].map((opt) => (
              <label
                key={opt.value}
                className={`flex items-start gap-3 rounded-xl p-4 cursor-pointer border-2 transition ${
                  paymentMethod === opt.value ? "border-amber-700 bg-amber-50" : "border-stone-200 hover:border-stone-300"
                }`}
              >
                <input
                  type="radio"
                  name="paymentMethod"
                  checked={paymentMethod === opt.value}
                  onChange={() => setPaymentMethod(opt.value)}
                  className="accent-amber-700 w-4 h-4 mt-1"
                />
                <span>
                  <span className="block font-medium text-stone-800">{opt.title}</span>
                  <span className="block text-sm text-stone-500">{opt.desc}</span>
                </span>
              </label>
            ))}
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

        <button
          disabled={placing || lines.length === 0}
          className="w-full bg-amber-700 text-white font-semibold py-3.5 rounded-lg hover:bg-amber-800 mt-6 disabled:opacity-60"
        >
          {placing
            ? paymentMethod === "UPI" ? "Opening payment page..." : "Placing order..."
            : paymentMethod === "UPI" ? `Pay ${formatPrice(total)} with UPI` : `Place Order · ${formatPrice(total)}`}
        </button>
        <p className="text-xs text-stone-500 text-center mt-3">
          {paymentMethod === "UPI" ? "You will be taken to PayU's secure page to pay." : "Pay when your order is delivered."}
        </p>
      </aside>
    </form>
  );
}