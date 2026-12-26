"use client";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { POLICY_LINKS, SITE } from "@/lib/site";

// Dark footer with the newsletter band (same look as the LUNOVRA demo)
export default function Footer() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  // There is no newsletter service yet, so this opens the customer's email app with a ready-made request
  const subscribe = (e: FormEvent) => {
    e.preventDefault();
    const subject = "Please add me to the LUNOVRA newsletter";
    const body = `Hi LUNOVRA team,\n\nPlease send new arrivals and festive offers to: ${email}\n\nThank you!`;
    window.location.href = `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  };

  return (
    <footer className="lv-footer">
      <div className="lv-footer-news">
        <h2>Subscribe to our emails</h2>
        <p>New arrivals and festive offers, straight to your inbox.</p>
        <form className="lv-news-form" onSubmit={subscribe}>
          <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Your email address" aria-label="Your email address" />
          <button className="lv-btn">Subscribe</button>
        </form>
        {sent && <p className="lv-news-done">Your email app has opened. Just press send and we&apos;ll add you.</p>}
      </div>

      <div className="lv-footer-grid">
        <div>
          <Link href="/" className="lv-footer-logo" aria-label="LUNOVRA home">
            <img src="/images/brand/lunovra-lockup.png" alt="LUNOVRA" width={1100} height={190} />
          </Link>
          <p className="lv-footer-about">{SITE.tagline} Handcrafted in Moradabad and delivered free across India.</p>
        </div>

        <div>
          <h3>Information</h3>
          <ul>
            {POLICY_LINKS.map((l) => (
              <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h3>Follow us</h3>
          <ul>
            <li><a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noreferrer">Instagram</a></li>
            <li><a href={`mailto:${SITE.email}`}>{SITE.email}</a></li>
            <li><a href={`tel:${SITE.phone.replace(/\s/g, "")}`}>{SITE.phone}</a></li>
            <li><Link href="/orders">Track my order</Link></li>
          </ul>
        </div>

        <div>
          <h3>We accept</h3>
          <div className="lv-pay">
            {["UPI", "Google Pay", "PhonePe", "Paytm", "BHIM"].map((m) => <span key={m}>{m}</span>)}
          </div>
          <p className="lv-footer-about" style={{ marginTop: 14, textAlign: "left" }}>Payments are secured by Razorpay.</p>
        </div>
      </div>

      <p className="lv-copy">© 2026 {SITE.name}. All rights reserved. · GSTIN {SITE.gstin}</p>
    </footer>
  );
}
