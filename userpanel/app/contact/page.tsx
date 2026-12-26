import type { Metadata } from "next";
import ContactForm from "@/components/ContactForm";
import Icon from "@/components/Icons";
import InfoPage, { Section } from "@/components/InfoPage";
import { fullAddress } from "@/lib/site";
import { getSite } from "@/lib/getSite";

export const metadata: Metadata = { title: "Contact Us" };

export default async function ContactPage() {
  const SITE = await getSite();
  const tel = (n: string) => `tel:${n.replace(/\s/g, "")}`;
  return (
    <InfoPage eyebrow="We're here to help" title="Contact us" intro="Questions about an order, a product or a bulk requirement? Reach out — we usually reply within one business day." current="/contact">
      <div className="grid sm:grid-cols-2 gap-4 mb-12">
        <a href={`mailto:${SITE.email}`} className="card p-6 hover:border-brass-300">
          <Icon name="mail" className="w-6 h-6 text-brass-600" />
          <p className="eyebrow !text-ink mt-4">Email</p>
          <p className="text-lg mt-1">{SITE.email}</p>
        </a>
        <a href={tel(SITE.phone)} className="card p-6 hover:border-brass-300">
          <Icon name="phone" className="w-6 h-6 text-brass-600" />
          <p className="eyebrow !text-ink mt-4">Customer support</p>
          <p className="text-lg mt-1">{SITE.phone}</p>
          <p className="text-xs text-stone-500 mt-1">{SITE.hours}</p>
        </a>
        <a href={tel(SITE.tradePhone)} className="card p-6 hover:border-brass-300">
          <Icon name="box" className="w-6 h-6 text-brass-600" />
          <p className="eyebrow !text-ink mt-4">Dealer · Wholesale · Export</p>
          <p className="text-lg mt-1">{SITE.tradePhone}</p>
        </a>
        <a href={`https://instagram.com/${SITE.instagram}`} target="_blank" rel="noreferrer" className="card p-6 hover:border-brass-300">
          <Icon name="heart" className="w-6 h-6 text-brass-600" />
          <p className="eyebrow !text-ink mt-4">Instagram</p>
          <p className="text-lg mt-1">@{SITE.instagram}</p>
        </a>
      </div>

      <Section title="Send us a message">
        <ContactForm />
      </Section>

      <Section title="Our addresses">
        <div className="grid sm:grid-cols-2 gap-4 !mt-5">
          <div className="card p-6">
            <p className="eyebrow !text-ink mb-2">Registered office</p>
            <p className="text-sm">{SITE.name} ({SITE.legalName})<br />{fullAddress(SITE)}</p>
          </div>
          <div className="card p-6">
            <p className="eyebrow !text-ink mb-2">Studio &amp; trade enquiries</p>
            <p className="text-sm">{SITE.studio}</p>
          </div>
        </div>
        <p className="text-sm text-stone-500">GSTIN: {SITE.gstin}</p>
      </Section>
    </InfoPage>
  );
}
