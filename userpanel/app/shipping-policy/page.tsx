import type { Metadata } from "next";
import InfoPage, { ContactNote, Section } from "@/components/InfoPage";
import { getSite } from "@/lib/getSite";

export const metadata: Metadata = { title: "Shipping Policy" };

export default async function ShippingPolicyPage() {
  const SITE = await getSite();
  return (
    <InfoPage eyebrow="Help" title="Shipping Policy" updated="December 2026" current="/shipping-policy" intro="Free delivery on every order, anywhere in India.">
      <Section title="Delivery charges">
        <p>Delivery is <strong>free on all orders</strong> shipped within India. The price you see at checkout is the final price, inclusive of GST.</p>
      </Section>

      <Section title="Processing & delivery time">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Orders are confirmed instantly once your UPI payment is successful.</li>
          <li>We pack and dispatch orders within <strong>{SITE.dispatchDays}</strong> from {SITE.address.city}, {SITE.address.state}.</li>
          <li>Delivery usually takes <strong>{SITE.deliveryDays}</strong> after dispatch, depending on your pincode.</li>
          <li>Remote areas and public holidays may add a few days.</li>
        </ul>
      </Section>

      <Section title="Tracking your order">
        <p>
          You can follow every step — Confirmed, Shipped, Out for Delivery and Delivered — from <strong>My Orders</strong> on this website.
          We also email you whenever the status changes, including courier details once your order is shipped.
        </p>
      </Section>

      <Section title="Shipping areas">
        <p>We currently ship to serviceable pincodes across India. For international or export orders, please contact our trade team at {SITE.tradePhone}.</p>
      </Section>

      <Section title="Damaged or missing items">
        <p>
          Every piece is checked and packed with care. If your parcel arrives damaged or an item is missing, please contact us within
          48 hours of delivery with photos of the package and product. We will arrange a replacement or a full refund.
        </p>
      </Section>

      <ContactNote />
    </InfoPage>
  );
}
