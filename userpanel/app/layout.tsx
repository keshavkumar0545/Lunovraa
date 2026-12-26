import "./globals.css";
import "./store.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cormorant_Garamond, Jost } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { SiteProvider } from "@/components/SiteProvider";
import { getSite } from "@/lib/getSite";
import { SITE } from "@/lib/site";

const display = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-cormorant" });
const sans = Jost({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-jost" });

export const metadata: Metadata = {
  title: { default: `${SITE.name} — Home Décor Online`, template: `%s | ${SITE.name}` },
  description: SITE.description,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const site = await getSite();
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        <SiteProvider site={site}>
          <AuthProvider>
            <Navbar />
            <main className="min-h-[70vh]">{children}</main>
            <Footer />
          </AuthProvider>
        </SiteProvider>
      </body>
    </html>
  );
}
