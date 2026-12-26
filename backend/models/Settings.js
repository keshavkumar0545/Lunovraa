import mongoose from "mongoose";

// Store details shown on the website (footer, contact page, policies).
// There is only one of these records; the admin edits it on the "Store Settings" page.
// The defaults are the details the website showed before this page existed.
const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, default: "store", unique: true },

    // Brand
    tagline: { type: String, default: "Elegant Display. Timeless Spaces." },
    footerAbout: { type: String, default: "Handcrafted in Moradabad and delivered free across India." },

    // Contact
    email: { type: String, default: "support@lunovra.in" },
    phone: { type: String, default: "+91 92869 29285" },
    tradePhone: { type: String, default: "+91 70889 90692" },
    instagram: { type: String, default: "lunovra.home" },
    hours: { type: String, default: "Mon – Sat, 10:00 AM – 7:00 PM" },

    // Business (GST)
    legalName: { type: String, default: "Sameer Ahmad" },
    gstin: { type: String, default: "09EFVPA6088A1Z6" },
    addressLine1: { type: String, default: "32, Moradabad Rampur Road" },
    addressLine2: { type: String, default: "Near Barwara Mazra Bus Stop, Barwara Mazra, Laxmipur Urf Katei" },
    city: { type: String, default: "Moradabad" },
    state: { type: String, default: "Uttar Pradesh" },
    pincode: { type: String, default: "244001" },
    studio: {
      type: String,
      default: "Rampur Dhoraha, Kasipur Road, Near Zakir Export, Gali No. 4, Moradabad, Uttar Pradesh - 244001",
    },

    // Newsletter band in the footer
    newsletterTitle: { type: String, default: "Subscribe to our emails" },
    newsletterText: { type: String, default: "New arrivals and festive offers, straight to your inbox." },

    // "We accept" in the footer
    paymentMethods: { type: [String], default: ["UPI", "Google Pay", "PhonePe", "Paytm", "BHIM"] },
    paymentNote: { type: String, default: "Payments are secured by Razorpay." },

    // Policy numbers
    dispatchDays: { type: String, default: "1–3 business days" },
    deliveryDays: { type: String, default: "4–8 business days" },
    returnDays: { type: Number, default: 7, min: 0, max: 60 },
    refundDays: { type: String, default: "5–7 business days" },
  },
  { timestamps: true }
);

export default mongoose.model("Settings", settingsSchema);
