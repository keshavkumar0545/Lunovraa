import { cacheLife } from "next/cache";
import { API_URL } from "./api";
import { mergeSite, SITE, Site } from "./site";

// Store details from the admin panel ("Store Settings"), for server components.
// Cached for about a minute, so a change in the admin shows on the website within 1-2 minutes.
// If the backend can't be reached, the built-in details from lib/site.ts are used.
export async function getSite(): Promise<Site> {
  "use cache";
  cacheLife("minutes");
  try {
    const res = await fetch(`${API_URL}/api/settings`);
    if (!res.ok) return SITE;
    return mergeSite(await res.json());
  } catch {
    return SITE;
  }
}
