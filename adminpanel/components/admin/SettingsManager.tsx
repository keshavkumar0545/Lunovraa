"use client";
import { FormEvent, useEffect, useState } from "react";
import { btnPrimary, Card } from "./AdminShell";
import Icon from "./Icon";
import { adminApi } from "@/lib/adminApi";

// Store details shown on the website: footer, Contact page, About page and policies.
// Saved with PUT /api/settings; the website picks up changes within 1-2 minutes.
type Settings = {
  tagline: string; footerAbout: string;
  email: string; phone: string; tradePhone: string; instagram: string; hours: string;
  legalName: string; gstin: string; addressLine1: string; addressLine2: string; city: string; state: string; pincode: string; studio: string;
  newsletterTitle: string; newsletterText: string;
  paymentMethods: string[]; paymentNote: string;
  dispatchDays: string; deliveryDays: string; returnDays: number; refundDays: string;
  updatedAt?: string;
};

type Field = { key: keyof Settings; label: string; hint?: string; wide?: boolean; long?: boolean; type?: string };

const SECTIONS: { title: string; note: string; fields: Field[] }[] = [
  {
    title: "Footer",
    note: "The dark band at the bottom of every page.",
    fields: [
      { key: "newsletterTitle", label: "Subscribe heading", hint: "e.g. Subscribe to our emails" },
      { key: "newsletterText", label: "Subscribe text", hint: "Line under the heading" },
      { key: "tagline", label: "Tagline", hint: "Shown under the logo" },
      { key: "footerAbout", label: "Text after the tagline", wide: true, long: true },
      { key: "paymentMethods", label: "We accept (payment badges)", hint: "Separate with commas: UPI, Google Pay, PhonePe", wide: true },
      { key: "paymentNote", label: "Line under the badges", wide: true },
    ],
  },
  {
    title: "Contact",
    note: "Used in the footer, the Contact page and at the end of every policy page.",
    fields: [
      { key: "email", label: "Support email", type: "email" },
      { key: "phone", label: "Phone (customers)" },
      { key: "tradePhone", label: "Phone (dealers, wholesale, export)" },
      { key: "instagram", label: "Instagram username", hint: "Without @, e.g. lunovra.home" },
      { key: "hours", label: "Working hours", hint: "e.g. Mon – Sat, 10:00 AM – 7:00 PM", wide: true },
    ],
  },
  {
    title: "Business details",
    note: "From your GST certificate. Shown on About, Contact, Terms and Privacy, and the GSTIN in the footer.",
    fields: [
      { key: "legalName", label: "Legal name (proprietor)" },
      { key: "gstin", label: "GSTIN" },
      { key: "addressLine1", label: "Address line 1", wide: true },
      { key: "addressLine2", label: "Address line 2", wide: true },
      { key: "city", label: "City" },
      { key: "state", label: "State" },
      { key: "pincode", label: "Pincode" },
      { key: "studio", label: "Studio / workshop address", wide: true, long: true },
    ],
  },
  {
    title: "Shipping & returns",
    note: "The numbers in the Shipping and Cancellation & Refunds policies and on the customer's order page.",
    fields: [
      { key: "dispatchDays", label: "Dispatch time", hint: "e.g. 1–3 business days" },
      { key: "deliveryDays", label: "Delivery time", hint: "e.g. 4–8 business days" },
      { key: "returnDays", label: "Return window (days after delivery)", type: "number" },
      { key: "refundDays", label: "Refund time", hint: "e.g. 5–7 business days" },
    ],
  },
];

const input =
  "w-full bg-white border border-stone-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-200 focus:border-indigo-500";

export default function SettingsManager() {
  const [form, setForm] = useState<Settings | null>(null);
  const [payments, setPayments] = useState(""); // payment badges as typed, comma separated
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = (s: Settings) => {
    setForm(s);
    setPayments(s.paymentMethods.join(", "));
  };

  useEffect(() => {
    adminApi<Settings>("/api/settings")
      .then(load)
      .catch((err) => setError(err instanceof Error ? err.message : "Could not load settings"));
  }, []);

  const set = (key: keyof Settings, value: string) => setForm((f) => f && { ...f, [key]: key === "returnDays" ? Number(value) : value });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      const { updatedAt, ...body } = form;
      void updatedAt;
      body.paymentMethods = payments.split(",").map((m) => m.trim()).filter(Boolean);
      load(await adminApi<Settings>("/api/settings", { method: "PUT", body: JSON.stringify(body) }));
      setNotice("Saved. The website shows the new details within 1–2 minutes.");
      setTimeout(() => setNotice(""), 5000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <Card className="p-8 text-sm text-stone-500">{error || "Loading settings..."}</Card>;

  return (
    <form onSubmit={save} className="space-y-5 pb-24">
      {SECTIONS.map((section) => (
        <Card key={section.title} className="p-6">
          <h2 className="font-display text-xl text-stone-900">{section.title}</h2>
          <p className="text-sm text-stone-500 mt-1 mb-5">{section.note}</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {section.fields.map((f) => {
              const value = f.key === "paymentMethods" ? payments : String(form[f.key] ?? "");
              const onChange = (v: string) => (f.key === "paymentMethods" ? setPayments(v) : set(f.key, v));
              return (
                <label key={f.key} className={`block ${f.wide ? "sm:col-span-2" : ""}`}>
                  <span className="block text-sm font-medium text-stone-700 mb-1.5">{f.label}</span>
                  {f.long ? (
                    <textarea rows={2} value={value} onChange={(e) => onChange(e.target.value)} className={input} />
                  ) : (
                    <input type={f.type || "text"} min={f.type === "number" ? 0 : undefined} max={f.type === "number" ? 60 : undefined} value={value} onChange={(e) => onChange(e.target.value)} className={input} />
                  )}
                  {f.hint && <span className="block text-xs text-stone-400 mt-1">{f.hint}</span>}
                </label>
              );
            })}
          </div>
          {section.title === "Footer" && (
            <div className="mt-5 flex flex-wrap gap-2">
              {payments.split(",").map((m) => m.trim()).filter(Boolean).map((m) => (
                <span key={m} className="text-xs border border-stone-300 rounded px-2.5 py-1 text-stone-600">{m}</span>
              ))}
            </div>
          )}
        </Card>
      ))}

      <div className="fixed bottom-0 right-0 left-0 lg:left-64 z-30 bg-white/95 backdrop-blur border-t border-stone-200 px-4 sm:px-8 py-3 flex items-center gap-4">
        <div className="flex-1 min-w-0 text-sm">
          {error ? <span className="text-rose-700">{error}</span> : notice ? <span className="text-emerald-700 inline-flex items-center gap-1.5"><Icon name="check" className="w-4 h-4" /> {notice}</span> : <span className="text-stone-500">Empty boxes keep the website&apos;s built-in details.</span>}
        </div>
        <button disabled={saving} className={btnPrimary}>{saving ? "Saving..." : "Save changes"}</button>
      </div>
    </form>
  );
}
