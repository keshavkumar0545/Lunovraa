import { Category, withProducts } from "./api";

// Groups your categories into the header menus (same menus as the LUNOVRA demo):
// Collections ▾ · Lighting ▾ · Kitchen & Storage ▾
export type NavGroup = { label: string; items: Category[] };

const isLighting = (c: Category) => /light|lamp|pendant/i.test(`${c.slug} ${c.name}`);
const isKitchen = (c: Category) => /kitchen|coffee|napkin|storage|basket|organi[sz]er/i.test(`${c.slug} ${c.name}`);

export function groupCategories(all: Category[]): NavGroup[] {
  const categories = withProducts(all); // empty categories are hidden from the menu
  const lighting = categories.filter(isLighting);
  const kitchen = categories.filter((c) => !isLighting(c) && isKitchen(c));
  const collections = categories.filter((c) => !lighting.includes(c) && !kitchen.includes(c));
  return [
    { label: "Collections", items: collections },
    { label: "Lighting", items: lighting },
    { label: "Kitchen & Storage", items: kitchen },
  ].filter((g) => g.items.length > 0);
}

export const categoryHref = (c: { slug: string }) => `/products?category=${encodeURIComponent(c.slug)}`;
export const productHref = (p: { slug?: string; _id: string }) => `/product/${p.slug || p._id}`;
