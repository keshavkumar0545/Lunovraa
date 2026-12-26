// Store details shown across the website (footer, contact page and policies).
// Taken from the LUNOVRA Product Catalog 2026 and the GST Registration Certificate.
export const SITE = {
  name: "LUNOVRA",
  tagline: "Elegant Display. Timeless Spaces.",
  motto: "Premium by Design",
  description:
    "Premium metal display stands, designer candle holders, pendant lights and kitchen organizers — crafted in Moradabad and delivered free across India.",
  website: "www.lunovra.in",
  footerAbout: "Handcrafted in Moradabad and delivered free across India.",
  newsletterTitle: "Subscribe to our emails",
  newsletterText: "New arrivals and festive offers, straight to your inbox.",
  paymentMethods: ["UPI", "Google Pay", "PhonePe", "Paytm", "BHIM"],
  paymentNote: "Payments are secured by Razorpay.",

  // Contact (from the catalog)
  email: "support@lunovra.in",
  phone: "+91 92869 29285",
  tradePhone: "+91 70889 90692", // dealer, wholesale, retail & export enquiries
  instagram: "lunovra.home",
  hours: "Mon – Sat, 10:00 AM – 7:00 PM",

  // Legal (from the GST certificate)
  legalName: "Sameer Ahmad",
  constitution: "Proprietorship",
  gstin: "09EFVPA6088A1Z6",
  address: {
    line1: "32, Moradabad Rampur Road",
    line2: "Near Barwara Mazra Bus Stop, Barwara Mazra, Laxmipur Urf Katei",
    city: "Moradabad",
    state: "Uttar Pradesh",
    pincode: "244001",
  },
  studio: "Rampur Dhoraha, Kasipur Road, Near Zakir Export, Gali No. 4, Moradabad, Uttar Pradesh - 244001",
  warehouse: "Khasra No. 472, Tehsil Sarojini Nagar, Bhokapur, Lucknow, Uttar Pradesh - 226401",

  // Policies
  dispatchDays: "1–3 business days",
  deliveryDays: "4–8 business days",
  returnDays: 7,
  refundDays: "5–7 business days",
};

// The same details, as the admin saved them on the "Store Settings" page (see lib/getSite.ts)
export type Site = Omit<typeof SITE, "returnDays" | "paymentMethods"> & { returnDays: number; paymentMethods: string[] };

type SavedSettings = Partial<Record<string, unknown>>;

// Saved settings on top of the defaults above. Empty values keep the default.
export function mergeSite(saved: SavedSettings): Site {
  const text = (key: string, fallback: string) => (typeof saved[key] === "string" && (saved[key] as string).trim() ? (saved[key] as string).trim() : fallback);
  const methods = Array.isArray(saved.paymentMethods) ? saved.paymentMethods.filter((m): m is string => typeof m === "string" && !!m.trim()) : null;
  const days = Number(saved.returnDays);
  return {
    ...SITE,
    tagline: text("tagline", SITE.tagline),
    footerAbout: text("footerAbout", SITE.footerAbout),
    email: text("email", SITE.email),
    phone: text("phone", SITE.phone),
    tradePhone: text("tradePhone", SITE.tradePhone),
    instagram: text("instagram", SITE.instagram),
    hours: text("hours", SITE.hours),
    legalName: text("legalName", SITE.legalName),
    gstin: text("gstin", SITE.gstin),
    address: {
      line1: text("addressLine1", SITE.address.line1),
      line2: text("addressLine2", SITE.address.line2),
      city: text("city", SITE.address.city),
      state: text("state", SITE.address.state),
      pincode: text("pincode", SITE.address.pincode),
    },
    studio: text("studio", SITE.studio),
    newsletterTitle: text("newsletterTitle", SITE.newsletterTitle),
    newsletterText: text("newsletterText", SITE.newsletterText),
    paymentMethods: methods ?? SITE.paymentMethods,
    paymentNote: text("paymentNote", SITE.paymentNote),
    dispatchDays: text("dispatchDays", SITE.dispatchDays),
    deliveryDays: text("deliveryDays", SITE.deliveryDays),
    returnDays: Number.isInteger(days) && days >= 0 ? days : SITE.returnDays,
    refundDays: text("refundDays", SITE.refundDays),
  };
}

export const fullAddress = (site: Site = SITE) => {
  const a = site.address;
  return `${a.line1}, ${a.line2}, ${a.city}, ${a.state} - ${a.pincode}`;
};

// Collections from the catalog. Create categories with these exact names in the admin panel
// so the links below open the right products.
export const COLLECTIONS = [
  { name: "Display Stands", slug: "display-stands", note: "The Ealse Collection — plates, frames, books & art", image: "/catalog/col-display-stands.jpg" },
  { name: "Candle & Diya", slug: "candle-diya", note: "Urlis, diyas & festive candle stands", image: "/catalog/col-candle-diya.jpg" },
  { name: "Candle Holders", slug: "candle-holders", note: "Tabletop, taper, pillar & wall-mounted", image: "/catalog/col-candle-holders.jpg" },
  { name: "Pendant Lights", slug: "pendant-lights", note: "Contemporary, industrial & vintage", image: "/catalog/col-pendant-lights.jpg" },
  { name: "Mug Holders", slug: "mug-holders", note: "Countertop, wall & under-shelf racks", image: "/catalog/col-mug-holders.jpg" },
  { name: "Coffee & Napkin Holders", slug: "coffee-napkin-holders", note: "Countertop organizers & baskets", image: "/catalog/col-coffee-napkin.jpg" },
  { name: "Kitchen Organizers", slug: "kitchen-organizers", note: "Fruit baskets, egg stands & wall storage", image: "/catalog/col-kitchen-organizers.jpg" },
];

export const POLICY_LINKS = [
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact Us" },
  { href: "/shipping-policy", label: "Shipping Policy" },
  { href: "/refund-policy", label: "Cancellation & Refunds" },
  { href: "/privacy-policy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms & Conditions" },
];
