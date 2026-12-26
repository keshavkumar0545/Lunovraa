import type { Metadata } from "next";
import InfoPage, { ContactNote, Section } from "@/components/InfoPage";
import { getSite } from "@/lib/getSite";

export const metadata: Metadata = { title: "Cancellation & Refund Policy" };

export default async function RefundPolicyPage() {
  const SITE = await getSite();
  return (
    <InfoPage eyebrow="Help" title="Cancellation & Refunds" updated="December 2026" current="/refund-policy" intro="Clear, simple rules — and refunds that go straight back to your UPI account.">
      <Section title="Cancelling an order">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>You can ask to cancel an order from <strong>My Orders</strong> any time <strong>before it is shipped</strong>. Just pick a reason.</li>
          <li>Our team reviews every request, usually within 24 hours. Once we approve it, a <strong>full refund</strong> is started through Razorpay.</li>
          <li>Once an order is shipped it can no longer be cancelled, but you may be able to return it (see below).</li>
          <li>We may cancel an order if an item goes out of stock or cannot be delivered to your pincode. You will receive a full refund.</li>
        </ul>
      </Section>

      <Section title="Returns">
        <p>We accept returns within <strong>{SITE.returnDays} days of delivery</strong> if the product is:</p>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>damaged in transit (please report within 48 hours of delivery),</li>
          <li>defective, or</li>
          <li>different from what you ordered.</li>
        </ul>
        <p>
          Open the order in <strong>My Orders</strong>, tap <strong>Request a return</strong> and tell us what went wrong. Please also email{" "}
          {SITE.email} clear photos with your order number (an unboxing video helps). Items must be unused and in their original packaging.
          Once we approve the return, we start your refund and arrange the pickup or tell you how to send the item back.
        </p>
      </Section>

      <Section title="Refunds">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Refunds are made to the <strong>same UPI account</strong> you paid from, through Razorpay.</li>
          <li>The refund starts as soon as we approve your cancellation or return. You get an email when we decide.</li>
          <li>The money usually reaches your account within <strong>{SITE.refundDays}</strong>, depending on your bank.</li>
          <li>Delivery is free, so there are no shipping charges to deduct.</li>
        </ul>
      </Section>

      <Section title="Failed payments">
        <p>
          An order is placed <strong>only after your payment is successful</strong>. If money was deducted but the payment failed or no order
          was created, it is automatically returned to your account by your bank / Razorpay, usually within {SITE.refundDays}.
        </p>
      </Section>

      <ContactNote />
    </InfoPage>
  );
}
