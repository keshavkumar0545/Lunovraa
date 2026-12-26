import type { Metadata } from "next";
import Link from "next/link";
import InfoPage, { ContactNote, Section } from "@/components/InfoPage";
import { fullAddress } from "@/lib/site";
import { getSite } from "@/lib/getSite";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default async function TermsPage() {
  const SITE = await getSite();
  return (
    <InfoPage eyebrow="Legal" title="Terms & Conditions" updated="December 2026" current="/terms" intro={`Please read these terms before shopping on ${SITE.website}.`}>
      <Section title="About these terms">
        <p>
          This website is owned and operated by {SITE.legalName}, a proprietorship trading as {SITE.name}, GSTIN {SITE.gstin}, with its
          registered address at {fullAddress(SITE)}. By using this website or placing an order, you agree to these terms.
        </p>
      </Section>

      <Section title="Your account">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>You must give accurate details (name, email, mobile number and address) when you register or order.</li>
          <li>You are responsible for keeping your password safe and for all activity on your account.</li>
          <li>We may suspend accounts that are used for fraud or misuse.</li>
        </ul>
      </Section>

      <Section title="Products & prices">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>All prices are in Indian Rupees (₹) and include applicable GST. Delivery is free.</li>
          <li>
            Our products are crafted in metal and finished by hand, so small variations in colour, finish or size are normal and are not
            defects. Photos are for illustration; sizes are approximate.
          </li>
          <li>We may change prices or stop selling a product at any time. The price you pay is the price shown at checkout.</li>
        </ul>
      </Section>

      <Section title="Orders & payment">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Payments are accepted only through UPI, processed securely by Razorpay.</li>
          <li>Your order is confirmed only after the payment is successful. You will receive a confirmation email.</li>
          <li>If a product becomes unavailable after you pay, we will cancel that order and refund you in full.</li>
        </ul>
      </Section>

      <Section title="Shipping, cancellation & returns">
        <p>
          Please see our <Link href="/shipping-policy" className="text-brass-700 underline">Shipping Policy</Link> and{" "}
          <Link href="/refund-policy" className="text-brass-700 underline">Cancellation &amp; Refund Policy</Link>. They form part of these terms.
        </p>
      </Section>

      <Section title="Intellectual property">
        <p>
          All content on this website — the {SITE.name} name and logo, product photos, designs and text — belongs to {SITE.name} and may not
          be copied or used without our written permission.
        </p>
      </Section>

      <Section title="Limitation of liability">
        <p>
          To the extent allowed by law, our total liability for any order is limited to the amount you paid for that order. We are not liable
          for delays caused by courier partners, natural events or other reasons beyond our control.
        </p>
      </Section>

      <Section title="Governing law">
        <p>These terms are governed by the laws of India. Any disputes are subject to the jurisdiction of the courts at {SITE.address.city}, {SITE.address.state}.</p>
      </Section>

      <ContactNote />
    </InfoPage>
  );
}
