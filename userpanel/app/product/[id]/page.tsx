import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import ImageGallery from "@/components/ImageGallery";
import ProductActions from "@/components/ProductActions";
import ProductCard from "@/components/ProductCard";
import ProductInfo, { ProductDetails } from "@/components/ProductInfo";
import { getData, Product, ProductList } from "@/lib/api";
import { categoryHref } from "@/lib/nav";

export default function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense fallback={<ProductPageSkeleton />}>
      <ProductView params={params} />
    </Suspense>
  );
}

async function ProductView({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await getData<Product | null>(`/api/products/${id}`, null);
  if (!product) notFound();

  return (
    <div className="lv-wrap lv-page">
      <nav className="lv-crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link> /{" "}
        {product.category && <><Link href={categoryHref(product.category)}>{product.category.name}</Link> / </>}
        {product.name}
      </nav>

      <div className="lv-pdp">
        <ImageGallery images={product.images} name={product.name} />
        <div>
          <ProductInfo product={product} />
          <ProductActions product={product} />
          <ProductDetails product={product} />
        </div>
      </div>

      {product.category && (
        <Suspense fallback={null}>
          <Related categorySlug={product.category.slug} productId={product._id} />
        </Suspense>
      )}
    </div>
  );
}

async function Related({ categorySlug, productId }: { categorySlug: string; productId: string }) {
  const data = await getData<ProductList>(`/api/products?category=${categorySlug}&limit=5`, { products: [], page: 1, pages: 0, total: 0 });
  const items = data.products.filter((p) => p._id !== productId).slice(0, 4);
  if (!items.length) return null;
  return (
    <section className="lv-section" style={{ paddingBottom: 0 }}>
      <div className="lv-heading"><h2 className="lv-title">You may also like</h2></div>
      <div className="lv-grid">
        {items.map((p) => <ProductCard key={p._id} product={p} />)}
      </div>
    </section>
  );
}

function ProductPageSkeleton() {
  return (
    <div className="lv-wrap lv-page lv-pdp animate-pulse">
      <div className="aspect-square bg-sand" />
      <div className="space-y-4">
        <div className="h-10 w-3/4 bg-sand" />
        <div className="h-7 w-40 bg-sand" />
        <div className="h-12 bg-sand" />
      </div>
    </div>
  );
}
