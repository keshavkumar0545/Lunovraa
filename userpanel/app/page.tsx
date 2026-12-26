import Link from "next/link";
import { Suspense } from "react";
import ProductCard from "@/components/ProductCard";
import Carousel from "@/components/store/Carousel";
import HeroSlider, { Slide } from "@/components/store/HeroSlider";
import { COLLECTIONS } from "@/lib/site";
import { Category, discountPercent, formatPrice, getData, PLACEHOLDER_IMG, Product, ProductList, withProducts } from "@/lib/api";
import { categoryHref, productHref } from "@/lib/nav";

const EMPTY: ProductList = { products: [], page: 1, pages: 0, total: 0 };

// Hero photos are in /public/hero (Unsplash licence: free for commercial use)
const SLIDES: Slide[] = [
  {
    title: "Elegant display. Timeless spaces.",
    text: "Handcrafted metal décor from Moradabad — candle holders, display stands and pendant lights, delivered free across India.",
    cta: "Shop the collection",
    href: "/products",
    image: "/hero/candle-desktop.jpg",
    mobileImage: "/hero/candle-mobile.jpg",
    alt: "A glowing candle on a soft rug with fairy lights",
  },
  {
    title: "Light that sets the mood",
    text: "Contemporary, industrial and vintage pendant lights for dining tables, cafés and cosy corners.",
    cta: "Shop pendant lights",
    href: "/products?category=pendant-lights",
    image: "/hero/pendant-desktop.jpg",
    mobileImage: "/hero/pendant-mobile.jpg",
    alt: "Brushed gold pendant lights hanging at different heights",
  },
  {
    title: "A beautiful, tidy kitchen",
    text: "Mug trees, coffee and napkin holders and fruit baskets that keep your counter neat and stylish.",
    cta: "Shop kitchen & storage",
    href: "/products?category=kitchen-organizers",
    image: "/hero/kitchen-desktop.jpg",
    mobileImage: "/hero/kitchen-mobile.jpg",
    alt: "A bright modern kitchen counter with lemons and cookware",
  },
];

const SERVICES = [
  ["M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6L3.3 9.3l6.1-.7z", "Thoughtfully curated décor"],
  ["M3 11 12 4l9 7v9H3z", "Made for every home"],
  ["M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z", "Secure UPI shopping"],
  ["M3 6h11v10H3zM14 9h4l3 3v4h-7", "Free delivery across India"],
];

export default function HomePage() {
  return (
    <>
      <HeroSlider slides={SLIDES} />

      <div className="lv-service">
        <div className="lv-wrap lv-service-inner">
          {SERVICES.map(([d, label]) => (
            <span key={label}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden><path d={d} /></svg>
              {label}
            </span>
          ))}
        </div>
      </div>

      <Suspense fallback={<SectionSkeleton />}>
        <HomeSections />
      </Suspense>
    </>
  );
}

async function HomeSections() {
  const [allCategories, featured, latest, deals] = await Promise.all([
    getData<Category[]>("/api/categories", []),
    getData<ProductList>("/api/products?featured=true&limit=10", EMPTY),
    getData<ProductList>("/api/products?sort=newest&limit=10", EMPTY),
    getData<ProductList>("/api/products?sort=rating&limit=24", EMPTY),
  ]);

  // Featured = products marked "featured" in the admin panel (falls back to top rated)
  const picks = featured.products.length ? featured.products : deals.products.slice(0, 10);
  // "The LUNOVRA edit": four discounted pieces from different categories
  const edit = pickEdit(deals.products.length ? deals.products : latest.products);
  // Newest products that are not already in the featured row
  const pickIds = new Set(picks.map((p) => p._id));
  const arrivals = latest.products.filter((p) => !pickIds.has(p._id)).slice(0, 10);
  // Only categories that have products. Photo: the one uploaded in the admin panel,
  // else the collection photo from the catalog (same name), else the first product's photo.
  const categories = withProducts(allCategories);
  const catalogPhoto = (slug: string) => COLLECTIONS.find((x) => x.slug === slug)?.image;
  const tiles = await Promise.all(
    categories.map(async (c) => ({ ...c, photo: c.image?.url || catalogPhoto(c.slug) || (await firstProductPhoto(c.slug)) }))
  );

  if (!categories.length && !latest.products.length) {
    return (
      <section className="lv-section lv-wrap lv-center">
        <span className="lv-eyebrow">Coming soon</span>
        <h2 className="lv-title">Our new collection is on its way</h2>
        <p className="lv-heading-desc">Fresh pieces are being added. Please check back soon.</p>
      </section>
    );
  }

  return (
    <>
      {tiles.length > 0 && (
        <section className="lv-section lv-wrap">
          <Heading eyebrow="Explore" title="Shop by Collection" />
          <div className="lv-tiles">
            {tiles.slice(0, 10).map((c) => (
              <Link key={c._id} href={categoryHref(c)} className="lv-tile">
                <div className="lv-tile-media"><img src={c.photo || PLACEHOLDER_IMG} alt="" loading="lazy" /></div>
                <span>{c.name} <Arrow /></span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {edit.length > 0 && (
        <section className="lv-section lv-band">
          <div className="lv-wrap">
            <Heading eyebrow="The LUNOVRA edit" title="Beautiful spaces, beautiful details" desc="Handpicked pieces at special prices." />
            <div className="lv-action-grid">
              {edit.map((p) => (
                <article key={p._id} className="lv-action-card">
                  <Link href={productHref(p)} className="lv-action-media">
                    {discountPercent(p) > 0 && <span className="lv-badge">{discountPercent(p)}% OFF</span>}
                    <img src={p.images?.[0]?.url || PLACEHOLDER_IMG} alt={p.name} loading="lazy" />
                  </Link>
                  <Link href={productHref(p)} className="lv-action-title">{p.name}</Link>
                  <p className="lv-price">
                    <span className="lv-now">{formatPrice(p.price)}</span>
                    {discountPercent(p) > 0 && <s>{formatPrice(p.oldPrice!)}</s>}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {picks.length > 0 && (
        <section className="lv-section lv-wrap">
          <Heading eyebrow="Handpicked for you" title="Featured Products" />
          <Carousel label="Featured products">
            {picks.map((p) => <ProductCard key={p._id} product={p} />)}
          </Carousel>
          <div className="lv-view-all">
            <Link href="/products" className="lv-btn lv-btn-ghost">Explore our collection <Arrow /></Link>
          </div>
        </section>
      )}

      <Editorial categories={categories} />

      {arrivals.length > 0 && (
        <section className="lv-section lv-wrap">
          <Heading eyebrow="Just landed" title="New Arrivals" />
          <Carousel label="New arrivals">
            {arrivals.map((p) => <ProductCard key={p._id} product={p} />)}
          </Carousel>
          <div className="lv-view-all">
            <Link href="/products?sort=newest" className="lv-btn lv-btn-ghost">View all new arrivals <Arrow /></Link>
          </div>
        </section>
      )}

      {tiles.length > 0 && (
        <section className="lv-section lv-band">
          <div className="lv-wrap">
            <Heading eyebrow="Keep exploring" title="Find your favourite corner" />
            <div className="lv-explore">
              {exploreCards(tiles).map((c) => (
                <Link key={c._id} href={categoryHref(c)} className="lv-explore-card">
                  <img src={c.photo || PLACEHOLDER_IMG} alt="" loading="lazy" />
                  <span>{c.name} <Arrow /></span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}

// Editorial banner: links to "Candle Holders" if that category exists
function Editorial({ categories }: { categories: Category[] }) {
  const target = categories.find((c) => c.slug === "candle-holders") || categories[0];
  return (
    <section className="lv-editorial">
      <div className="lv-editorial-image" style={{ backgroundImage: "url(/catalog/story.jpg)" }} role="img" aria-label="LUNOVRA candle holders on a styled table" />
      <div className="lv-editorial-content">
        <span className="lv-eyebrow">The art of living</span>
        <h2>Small details. <em>Beautiful difference.</em></h2>
        <p>Warm metal finishes, soft candlelight and pieces made to be noticed — crafted in Moradabad for homes, cafés and gifting.</p>
        <Link href={target ? categoryHref(target) : "/products"} className="lv-btn">
          Explore {target?.name || "the collection"} <Arrow />
        </Link>
      </div>
    </section>
  );
}

function Heading({ eyebrow, title, desc }: { eyebrow: string; title: string; desc?: string }) {
  return (
    <div className="lv-heading">
      <span className="lv-eyebrow">{eyebrow}</span>
      <h2 className="lv-title">{title}</h2>
      {desc && <p className="lv-heading-desc">{desc}</p>}
    </div>
  );
}

function Arrow() {
  return (
    <svg width="13" height="13" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" aria-hidden>
      <path d="M4 10 10 4M5 4h5v5" />
    </svg>
  );
}

function pickEdit(products: Product[]) {
  const sorted = [...products].sort((a, b) => discountPercent(b) - discountPercent(a));
  const seen = new Set<string>();
  const out: Product[] = [];
  for (const p of sorted) {
    const cat = p.category?._id || p._id;
    if (seen.has(cat)) continue;
    seen.add(cat);
    out.push(p);
    if (out.length === 4) return out;
  }
  for (const p of sorted) if (out.length < 4 && !out.includes(p)) out.push(p);
  return out;
}

// Four categories for the last section (the ones not shown first in the tiles, if there are enough)
function exploreCards<T extends Category>(tiles: T[]) {
  return tiles.length >= 8 ? tiles.slice(-4) : [...tiles].reverse().slice(0, 4);
}

async function firstProductPhoto(slug: string) {
  const data = await getData<ProductList>(`/api/products?category=${encodeURIComponent(slug)}&limit=1`, EMPTY);
  return data.products[0]?.images?.[0]?.url;
}

function SectionSkeleton() {
  return (
    <section className="lv-section lv-wrap">
      <div className="lv-heading"><div className="h-10 w-72 mx-auto bg-sand animate-pulse" /></div>
      <div className="lv-tiles">
        {Array.from({ length: 5 }).map((_, i) => <div key={i} className="lv-tile-media animate-pulse" />)}
      </div>
    </section>
  );
}
