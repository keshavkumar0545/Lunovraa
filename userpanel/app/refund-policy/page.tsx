import type { Metadata } from "next";
import InfoPage, { ContactNote, Section } from "@/components/InfoPage";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { title: "Cancellation & Refund Policy" };

export default function RefundPolicyPage() {
  return (
    <InfoPage eyebrow="Help" title="Cancellation & Refunds" updated="December 2026" current="/refund-policy" intro="Clear, simple rules — and refunds that go straight back to your UPI account.">
      <Section title="Cancelling an order">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>You can cancel an order yourself from <strong>My Orders</strong> any time <strong>before it is shipped</strong>.</li>
          <li>When you cancel a paid order, a <strong>full refund</strong> is started automatically.</li>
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
          Please email {SITE.email} with your order number and clear photos (an unboxing video helps). Items must be unused and in their
          original packaging. Once approved, we arrange the pickup or tell you how to send the item back.
        </p>
      </Section>

      <Section title="Refunds">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Refunds are made to the <strong>same UPI account</strong> you paid from, through Razorpay.</li>
          <li>Cancelled orders are refunded immediately; returns are refunded once we receive and check the item.</li>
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