import type { Metadata } from "next";
import InfoPage, { ContactNote, Section } from "@/components/InfoPage";
import { getSite } from "@/lib/getSite";

export const metadata: Metadata = { title: "Privacy Policy" };

export default async function PrivacyPolicyPage() {
  const SITE = await getSite();
  return (
    <InfoPage eyebrow="Legal" title="Privacy Policy" updated="December 2026" current="/privacy-policy" intro={`How ${SITE.name} collects, uses and protects your information.`}>
      <Section title="Who we are">
        <p>
          This website ({SITE.website}) is operated by {SITE.legalName}, trading as {SITE.name} (GSTIN {SITE.gstin}), {SITE.address.city},{" "}
          {SITE.address.state}. In this policy, &quot;we&quot; and &quot;us&quot; mean {SITE.name}.
        </p>
      </Section>

      <Section title="Information we collect">
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Account details:</strong> your name, email address, mobile number and password (stored securely as a one-way hash).</li>
          <li><strong>Order details:</strong> delivery address, products ordered and order history.</li>
          <li><strong>Payment details:</strong> payments are handled by Razorpay. We receive only the payment status, payment ID and the UPI ID used — we never see or store your UPI PIN or bank details.</li>
          <li><strong>Browser storage:</strong> we keep your cart, login session and last address in your browser&apos;s local storage so you don&apos;t have to enter them again.</li>
        </ul>
      </Section>

      <Section title="How we use it">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>To process, ship and deliver your orders, and to process refunds.</li>
          <li>To send order emails (confirmation, shipping updates, cancellations).</li>
          <li>To answer your questions and provide customer support.</li>
          <li>To keep our website secure and prevent fraud.</li>
        </ul>
        <p>We do <strong>not</strong> sell or rent your personal information to anyone.</p>
      </Section>

      <Section title="Who we share it with">
        <ul className="list-disc pl-5 space-y-1.5">
          <li><strong>Razorpay</strong> — to process your payment and refunds.</li>
          <li><strong>Courier partners</strong> — your name, phone and address, only to deliver your order.</li>
          <li><strong>Government authorities</strong> — only when required by law.</li>
        </ul>
      </Section>

      <Section title="Your choices">
        <p>
          You can ask us to view, correct or delete your account and personal data at any time by emailing {SITE.email}. Some order
          records must be kept for tax and accounting purposes as required by Indian law.
        </p>
      </Section>

      <Section title="Security">
        <p>
          Our website uses HTTPS encryption. Passwords are hashed and payments are processed on Razorpay&apos;s PCI-DSS compliant platform.
        </p>
      </Section>

      <Section title="Changes to this policy">
        <p>We may update this policy from time to time. The date at the top shows when it was last changed.</p>
      </Section>

      <ContactNote />
    </InfoPage>
  );
}
