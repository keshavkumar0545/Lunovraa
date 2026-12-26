import { discountPercent, formatPrice, Product } from "@/lib/api";

// Name, price and stock. Used on the product page and the Buy Now page.
export default function ProductInfo({ product }: { product: Product }) {
  const discount = discountPercent(product);
  return (
    <div className="lv-pdp-info">
      {product.category && <span className="lv-eyebrow">{product.category.name}</span>}
      <h1>{product.name}</h1>
      <p className="lv-price lv-price-big">
        <span className="lv-now">{formatPrice(product.price)}</span>
        {discount > 0 && (
          <>
            <s>{formatPrice(product.oldPrice!)}</s>
            <span className="lv-badge lv-badge-inline">{discount}% OFF</span>
          </>
        )}
      </p>
      <p className="lv-pdp-note">Inclusive of all taxes. Free delivery across India.</p>
      {product.stock > 0 && product.stock <= 5 && <p className="lv-stock">Only {product.stock} left in stock</p>}
      {product.stock <= 0 && <p className="lv-stock">Out of stock</p>}
    </div>
  );
}

// "Details" block: description plus material, size and colour
export function ProductDetails({ product }: { product: Product }) {
  const details = [
    ["Category", product.category?.name],
    ["Material", product.material],
    ["Dimensions", product.dimensions],
    ["Colour", product.color],
  ].filter(([, v]) => v);

  return (
    <section className="lv-desc">
      <h2>Details</h2>
      <p style={{ whiteSpace: "pre-line" }}>{product.description || "A beautiful piece to complete your space."}</p>
      <ul>
        {details.map(([label, value]) => <li key={label}>{label}: {value}</li>)}
        <li>Free delivery across India · dispatched in 1–3 business days</li>
        <li>Secure UPI payment by Razorpay</li>
      </ul>
    </section>
  );
}
