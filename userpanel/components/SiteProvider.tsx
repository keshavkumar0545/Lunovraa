"use client";
import { createContext, ReactNode, useContext } from "react";
import { SITE, Site } from "@/lib/site";

// Gives client components (footer, contact form, order page) the store details from the admin panel
const SiteContext = createContext<Site>(SITE);

export function SiteProvider({ site, children }: { site: Site; children: ReactNode }) {
  return <SiteContext.Provider value={site}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);
