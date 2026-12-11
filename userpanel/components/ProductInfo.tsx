import Icon from "./Icons";
import { discountPercent, formatPrice, Product } from "@/lib/api";

// Name, price, stock, full description and details. Used on the product page and the Buy Now page.
export default function ProductInfo({ product }: { product: Product }) {
  const discount = discountPercent(product);
  const details = [
    ["Category", product.category?.name],
    ["Material", product.material],
    ["Dimensions", product.dimensions],
    ["Colour", product.color],
  ].filter(([, v]) => v);

  return (
    <div>
      {product.category && <p className="eyebrow">{product.category.name}</p>}
      <h1 className="font-display text-4xl md:text-5xl font-semibold leading-tight mt-3">{product.name}</h1>
      {!!product.rating && <p className="text-sm text-stone-500 mt-2">★ {product.rating} rating</p>}

      <div className="flex flex-wrap items-baseline gap-3 mt-5">
        <span className="text-3xl font-medium">{formatPrice(product.price)}</span>
        {discount > 0 && (
          <>
            <span className="text-lg text-stone-400 line-through">{formatPrice(product.oldPrice!)}</span>
            <span className="bg-brass-100 text-brass-800 text-xs font-medium px-2.5 py-1 rounded-full">Save {discount}%</span>
          </>
        )}
      </div>
      <p className="text-xs text-stone-500 mt-1.5">Inclusive of all taxes · Free delivery</p>

      <p className={`mt-5 inline-flex items-center gap-2 text-sm font-medium ${product.stock > 5 ? "text-emerald-700" : product.stock > 0 ? "text-brass-700" : "text-rose-700"}`}>
        <span className={`w-2 h-2 rounded-full ${product.stock > 5 ? "bg-emerald-500" : product.stock > 0 ? "bg-brass-500" : "bg-rose-500"}`} />
        {product.stock > 5 ? "In stock, ready to ship" : product.stock > 0 ? `Only ${product.stock} left in stock` : "Out of stock"}
      </p>

      <div className="mt-8 border-t border-linen pt-6">
        <h2 className="eyebrow !text-ink mb-3">Description</h2>
        <p className="text-stone-600 leading-relaxed whitespace-pre-line font-light">
          {product.description || "A beautiful piece to complete your space."}
        </p>
      </div>

      {details.length > 0 && (
        <div className="mt-6">
          <h2 className="eyebrow !text-ink mb-3">Details</h2>
          <dl className="grid grid-cols-[110px_1fr] text-sm">
            {details.map(([label, value]) => (
              <div key={label} className="contents">
                <dt className="py-2.5 border-b border-linen text-stone-500">{label}</dt>
                <dd className="py-2.5 border-b border-linen">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      <div className="mt-8 grid grid-cols-3 gap-3 text-center text-xs text-stone-600">
        {[
          ["truck", "Free delivery"],
          ["shield", "Secure checkout"],
          ["upi", "Pay by UPI"],
        ].map(([icon, label]) => (
          <div key={label} className="bg-sand rounded-xl py-4 px-2 flex flex-col items-center gap-2">
            <Icon name={icon as "truck"} className="w-5 h-5 text-brass-600" />
            {label}
          </div>
        ))}
      </div>
    </div>
  );
}