"use client";
import Link from "next/link";
import { ChangeEvent, FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Icon from "@/components/Icons";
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
    <form onSubmit={pay} className="grid lg:grid-cols-[1fr_400px] gap-10">
      <div className="space-y-6">
        {/* Address */}
        <section className="card p-7">
          <Step n={1} title="Delivery address" />
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full name"><input name="fullName" required value={address.fullName} onChange={handleChange} className="input" /></Field>
            <Field label="Mobile number"><input name="phone" required inputMode="numeric" maxLength={10} placeholder="10-digit mobile" value={address.phone} onChange={handleChange} className="input" /></Field>
            <Field label="Address" wide>
              <textarea name="street" required rows={2} placeholder="House no., building, street, area" value={address.street} onChange={handleChange} className="input resize-none" />
            </Field>
            <Field label="City"><input name="city" required value={address.city} onChange={handleChange} className="input" /></Field>
            <Field label="State"><input name="state" required value={address.state} onChange={handleChange} className="input" /></Field>
            <Field label="Pincode"><input name="pincode" required inputMode="numeric" maxLength={6} value={address.pincode} onChange={handleChange} className="input" /></Field>
          </div>
        </section>

        {/* Payment (UPI only) */}
        <section className="card p-7">
          <Step n={2} title="Payment" />
          <div className="flex items-start gap-4 rounded-xl p-5 border-2 border-ink bg-sand/60">
            <span className="w-11 h-11 rounded-full bg-ink text-ivory flex items-center justify-center shrink-0">
              <Icon name="upi" />
            </span>
            <div className="flex-1">
              <div className="flex items-center justify-between gap-3">
                <p className="font-medium">UPI</p>
                <span className="w-5 h-5 rounded-full border-[6px] border-ink" />
              </div>
              <p className="text-sm text-stone-600 mt-1">Google Pay, PhonePe, Paytm, BHIM or any UPI app.</p>
              <p className="text-sm text-stone-600">On a computer, scan the QR code. On a phone, tap your UPI app.</p>
            </div>
          </div>
          <p className="flex items-center gap-2 text-xs text-stone-500 mt-4">
            <Icon name="shield" className="w-4 h-4 text-brass-600" />
            Payments are processed securely by Razorpay. Your order is placed only after the payment is successful.
          </p>
        </section>
      </div>

      {/* Summary */}
      <aside className="card p-7 h-fit lg:sticky lg:top-32">
        <Step n={3} title="Order summary" />
        <ul className="space-y-4 max-h-72 overflow-y-auto mb-6 pr-1">
          {lines.map((l) => (
            <li key={l.productId} className="flex gap-3 items-center">
              <div className="relative shrink-0">
                <img src={l.image || PLACEHOLDER_IMG} alt="" className="w-16 h-16 rounded-xl object-cover bg-sand" />
                <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-ink text-ivory text-[11px] flex items-center justify-center">{l.qty}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm line-clamp-2">{l.name}</p>
                <p className="text-xs text-stone-500">{formatPrice(l.price)} each</p>
              </div>
              <p className="text-sm font-medium">{formatPrice(l.price * l.qty)}</p>
            </li>
          ))}
        </ul>

        <PriceSummary itemsPrice={itemsPrice} itemCount={itemCount} />

        {error && <p className="bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl px-4 py-3 mt-5">{error}</p>}
        {info && <p className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm rounded-xl px-4 py-3 mt-5">{info}</p>}

        <button disabled={paying || lines.length === 0} className="btn-primary w-full mt-6 !py-4 text-[15px]">
          {paying ? "Waiting for payment..." : <><Icon name="lock" className="w-4 h-4" /> Pay {formatPrice(total)} with UPI</>}
        </button>
        <p className="text-xs text-stone-500 text-center mt-3 leading-relaxed">
          A secure Razorpay window will open. No money is taken if you close it. By paying you agree to our{" "}
          <Link href="/terms" className="underline">Terms</Link> and <Link href="/refund-policy" className="underline">Refund Policy</Link>.
        </p>
      </aside>
    </form>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <h2 className="flex items-center gap-3 mb-6">
      <span className="w-8 h-8 rounded-full bg-brass-100 text-brass-800 text-sm font-medium flex items-center justify-center">{n}</span>
      <span className="font-display text-2xl font-semibold">{title}</span>
    </h2>
  );
}

function Field({ label, wide, children }: { label: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="block text-xs font-medium text-stone-600 mb-1.5 tracking-wide">{label}</span>
      {children}
    </label>
  );
}