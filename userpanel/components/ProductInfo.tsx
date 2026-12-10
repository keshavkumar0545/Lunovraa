import { discountPercent, formatPrice, Product } from "@/lib/api";

// Name, price, stock, full description and details. Used on the product page and the Buy Now page.
export default function ProductInfo({ product }: { product: Product }) {
  const discount = discountPercent(product);
  const details = [
    ["Category", product.category?.name],
    ["Material", product.material],
    ["Dimensions", product.dimensions],
    ["Color", product.color],
  ].filter(([, v]) => v);

  return (
    <div>
      {product.category && <p className="text-sm uppercase tracking-wide text-amber-700">{product.category.name}</p>}
      <h1 className="text-3xl md:text-4xl font-serif font-bold text-stone-900 mt-2">{product.name}</h1>
      {!!product.rating && <p className="text-yellow-500 mt-2">⭐ {product.rating}</p>}

      <div className="flex flex-wrap items-center gap-3 mt-5">
        <span className="text-3xl font-bold text-stone-900">{formatPrice(product.price)}</span>
        {discount > 0 && (
          <>
            <span className="text-lg text-stone-400 line-through">{formatPrice(product.oldPrice!)}</span>
            <span className="bg-rose-100 text-rose-700 text-sm font-semibold px-2 py-1 rounded">{discount}% OFF</span>
          </>
        )}
      </div>
      <p className="text-sm text-stone-500 mt-1">Inclusive of all taxes · ₹40 delivery charge</p>

      <p className={`mt-4 font-medium ${product.stock > 5 ? "text-emerald-700" : product.stock > 0 ? "text-orange-600" : "text-rose-600"}`}>
        {product.stock > 5 ? "✓ In stock" : product.stock > 0 ? `Only ${product.stock} left!` : "Out of stock"}
      </p>

      <div className="mt-6">
        <h2 className="font-semibold text-stone-900 mb-2">Description</h2>
        <p className="text-stone-600 leading-relaxed whitespace-pre-line">
          {product.description || "No description added for this product yet."}
        </p>
      </div>

      {details.length > 0 && (
        <div className="mt-6">
          <h2 className="font-semibold text-stone-900 mb-2">Product Details</h2>
          <table className="w-full text-sm">
            <tbody>
              {details.map(([label, value]) => (
                <tr key={label} className="border-b border-stone-200">
                  <td className="py-2 text-stone-500 w-32">{label}</td>
                  <td className="py-2 text-stone-800">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-6 grid grid-cols-3 gap-3 text-center text-xs text-stone-600">
        <div className="bg-white rounded-lg p-3 shadow-sm">🚚 ₹40 flat delivery</div>
        <div className="bg-white rounded-lg p-3 shadow-sm">💵 Cash on Delivery</div>
        <div className="bg-white rounded-lg p-3 shadow-sm">📱 UPI payment</div>
      </div>
    </div>
  );
}