"use client";
import { FormEvent, useState } from "react";
import { useSite } from "@/components/SiteProvider";

// Opens the customer's email app with the message filled in (no server needed)
export default function ContactForm() {
  const SITE = useSite();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState("Order help");
  const [message, setMessage] = useState("");

  const send = (e: FormEvent) => {
    e.preventDefault();
    const subject = `${topic} — ${name}`;
    const body = `${message}\n\nName: ${name}\nPhone: ${phone}`;
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form onSubmit={send} className="card p-6 grid sm:grid-cols-2 gap-4 !mt-5">
      <label className="block">
        <span className="block text-xs font-medium text-stone-600 mb-1.5">Your name</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} className="input" />
      </label>
      <label className="block">
        <span className="block text-xs font-medium text-stone-600 mb-1.5">Mobile number</span>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="numeric" className="input" />
      </label>
      <label className="block sm:col-span-2">
        <span className="block text-xs font-medium text-stone-600 mb-1.5">Topic</span>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} className="input">
          <option>Order help</option>
          <option>Product question</option>
          <option>Bulk / dealer enquiry</option>
          <option>Return or refund</option>
          <option>Other</option>
        </select>
      </label>
      <label className="block sm:col-span-2">
        <span className="block text-xs font-medium text-stone-600 mb-1.5">Message</span>
        <textarea required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} className="input resize-none" placeholder="Include your order number if it's about an order" />
      </label>
      <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-stone-500">This opens your email app with the message ready to send.</p>
        <button className="btn-primary">Send message</button>
      </div>
    </form>
  );
}
