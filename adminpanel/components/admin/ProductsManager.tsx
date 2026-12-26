"use client";
import { FormEvent, useEffect, useState } from "react";
import DeleteAllProducts from "./DeleteAllProducts";
import Icon from "./Icon";
import ProductForm from "./ProductForm";
import { adminApi } from "@/lib/adminApi";
import { Category, formatPrice, PLACEHOLDER_IMG, Product, ProductList } from "@/lib/api";

type StockFilter = "" | "low" | "out";

export default function ProductsManager({ onChanged, initialStock = "" }: { onChanged?: () => void; initialStock?: StockFilter }) {
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // search text that was submitted
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState<StockFilter>(initialStock);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ProductList | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [editing, setEditing] = useState<Product | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [allCount, setAllCount] = useState(0); // every product, ignoring filters

  useEffect(() => {
    adminApi<Category[]>("/api/categories").then(setCategories).catch(() => {});
  }, []);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams({ page: String(page), limit: "15" });
    if (query) params.set("search", query);
    if (category) params.set("category", category);
    if (stock) params.set("stock", stock);
    adminApi<ProductList>(`/api/products/admin/list?${params}`)
      .then((d) => {
        if (cancelled) return;
        setData(d);
        setError("");
      })
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load products"));
    return () => {
      cancelled = true;
    };
  }, [query, category, stock, page, reloadKey]);

  useEffect(() => {
    adminApi<ProductList>("/api/products/admin/list?page=1&limit=1")
      .then((d) => setAllCount(d.total))
      .catch(() => {});
  }, [reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  const replace = (updated: Product) =>
    setData((d) => d && { ...d, products: d.products.map((p) => (p._id === updated._id ? { ...p, ...updated, category: p.category } : p)) });

  const quickUpdate = async (product: Product, changes: Partial<Product>, msg: string) => {
    try {
      const updated = await adminApi<Product>(`/api/products/${product._id}`, { method: "PUT", body: JSON.stringify(changes) });
      replace(updated);
      flash(msg);
      onChanged?.();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not update product");
    }
  };

  const remove = async (product: Product) => {
    if (!confirm(`Delete "${product.name}"?\n\nThis also deletes its images. Old orders keep their copy of the product name and price.`)) return;
    try {
      await adminApi(`/api/products/${product._id}`, { method: "DELETE" });
      flash(`"${product.name}" deleted`);
      reload();
      onChanged?.();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not delete product");
    }
  };

  const submitSearch = (e: FormEvent) => {
    e.preventDefault();
    setPage(1);
    setQuery(search.trim());
  };

  // Edit screen replaces the list
  if (editing) {
    return (
      <div>
        <button onClick={() => setEditing(null)} className="text-sm text-indigo-700 hover:underline mb-4">← Back to products</button>
        <h3 className="text-lg font-semibold text-stone-900 mb-4">Edit: {editing.name}</h3>
        <ProductForm
          product={editing}
          onCancel={() => setEditing(null)}
          onSuccess={(msg) => {
            setEditing(null);
            flash(msg);
            reload();
            onChanged?.();
          }}
        />
      </div>
    );
  }

  return (
    <div>
      <div className="flex flex-wrap gap-3 mb-5">
        <form onSubmit={submitSearch} className="flex gap-2 flex-1 min-w-60">
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products by name..." className="flex-1 border border-stone-300 rounded-lg px-3 py-2" />
          <button className="bg-[#262321] text-white px-4 rounded-lg hover:bg-indigo-700 transition">Search</button>
        </form>
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="border border-stone-300 rounded-lg px-3 py-2 bg-white">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}
        </select>
        <select value={stock} onChange={(e) => { setStock(e.target.value as StockFilter); setPage(1); }} className="border border-stone-300 rounded-lg px-3 py-2 bg-white">
          <option value="">All stock</option>
          <option value="low">Low stock (1–5)</option>
          <option value="out">Out of stock</option>
        </select>
        <div className="ml-auto">
          <DeleteAllProducts
            total={allCount}
            onDone={(deleted, failed) => {
              flash(failed ? `${deleted} products deleted, ${failed} could not be deleted` : `All ${deleted} products deleted`);
              setPage(1);
              reload();
              onChanged?.();
            }}
          />
        </div>
      </div>

      {notice && <p className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg px-4 py-2.5 mb-4 text-sm">{notice}</p>}
      {error && <p className="bg-rose-50 text-rose-700 rounded-lg px-4 py-3 mb-4">{error}</p>}

      {data === null ? (
        <p className="text-stone-500">Loading products...</p>
      ) : data.products.length === 0 ? (
        <p className="text-stone-500 bg-stone-50 rounded-xl p-8 text-center">No products found.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-stone-500 border-b border-stone-200">
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Price</th>
                <th className="py-2 pr-3">Stock</th>
                <th className="py-2 pr-3 text-center">Trending</th>
                <th className="py-2 pr-3 text-center">Visible</th>
                <th className="py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {data.products.map((p) => (
                <ProductRow
                  key={`${p._id}-${p.stock}`}
                  product={p}
                  onStock={(n) => quickUpdate(p, { stock: n }, `Stock of "${p.name}" set to ${n}`)}
                  onToggle={(field) =>
                    quickUpdate(p, { [field]: !(field === "isActive" ? p.isActive !== false : p.isFeatured) }, `"${p.name}" updated`)
                  }
                  onEdit={() => setEditing(p)}
                  onDelete={() => remove(p)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && data.pages > 1 && (
        <div className="flex justify-center items-center gap-4 mt-6">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 border border-stone-300 rounded-lg disabled:opacity-40">← Prev</button>
          <span className="text-stone-600 text-sm">Page {data.page} of {data.pages} · {data.total} products</span>
          <button disabled={page >= data.pages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 border border-stone-300 rounded-lg disabled:opacity-40">Next →</button>
        </div>
      )}
    </div>
  );
}

type RowProps = {
  product: Product;
  onStock: (n: number) => Promise<void>;
  onToggle: (field: "isFeatured" | "isActive") => void;
  onEdit: () => void;
  onDelete: () => void;
};

function ProductRow({ product: p, onStock, onToggle, onEdit, onDelete }: RowProps) {
  const [stock, setStock] = useState(String(p.stock));
  const [saving, setSaving] = useState(false);
  const visible = p.isActive !== false;
  const stockChanged = stock !== "" && Number(stock) !== p.stock;

  const saveStock = async () => {
    const n = Math.floor(Number(stock));
    if (!(n >= 0)) return alert("Stock must be 0 or more");
    setSaving(true);
    await onStock(n);
    setSaving(false);
  };

  return (
    <tr className={`border-b border-stone-100 ${visible ? "" : "opacity-60"}`}>
      <td className="py-3 pr-3">
        <div className="flex items-center gap-3">
          <img src={p.images[0]?.url || PLACEHOLDER_IMG} alt="" className="w-12 h-12 rounded-lg object-cover" />
          <div className="min-w-0">
            <p className="font-medium text-stone-800 line-clamp-1">{p.name}</p>
            <p className="text-xs text-stone-500">{p.category?.name || "No category"}</p>
          </div>
        </div>
      </td>
      <td className="py-3 pr-3 whitespace-nowrap">
        <p className="font-semibold">{formatPrice(p.price)}</p>
        {p.oldPrice ? <p className="text-xs text-stone-400 line-through">{formatPrice(p.oldPrice)}</p> : null}
      </td>
      <td className="py-3 pr-3">
        <div className="flex items-center gap-1">
          <button onClick={() => setStock(String(Math.max(0, Number(stock) - 1)))} className="w-7 h-7 border border-stone-300 rounded">−</button>
          <input
            type="number"
            min="0"
            value={stock}
            onChange={(e) => setStock(e.target.value)}
            className={`w-16 text-center border rounded px-1 py-1 ${p.stock === 0 ? "border-rose-300 bg-rose-50" : p.stock <= 5 ? "border-indigo-300 bg-indigo-50" : "border-stone-300"}`}
          />
          <button onClick={() => setStock(String(Number(stock) + 1))} className="w-7 h-7 border border-stone-300 rounded">+</button>
          {stockChanged && (
            <button onClick={saveStock} disabled={saving} className="ml-1 text-xs bg-indigo-700 text-white px-2 py-1.5 rounded disabled:opacity-60">
              {saving ? "..." : "Save"}
            </button>
          )}
        </div>
        {p.stock === 0 && <p className="text-xs text-rose-600 mt-1">Out of stock</p>}
      </td>
      <td className="py-3 pr-3 text-center">
        <Toggle on={!!p.isFeatured} onClick={() => onToggle("isFeatured")} />
      </td>
      <td className="py-3 pr-3 text-center">
        <Toggle on={visible} onClick={() => onToggle("isActive")} />
      </td>
      <td className="py-3 text-right whitespace-nowrap">
        <button onClick={onEdit} className="inline-flex items-center gap-1.5 text-indigo-700 hover:bg-indigo-50 px-3 py-1.5 rounded-lg"><Icon name="edit" className="w-4 h-4" /> Edit</button>
        <button onClick={onDelete} className="inline-flex items-center gap-1.5 text-rose-600 hover:bg-rose-50 px-3 py-1.5 rounded-lg"><Icon name="trash" className="w-4 h-4" /> Delete</button>
      </td>
    </tr>
  );
}

function Toggle({ on, onClick }: { on: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`w-10 h-6 rounded-full relative transition ${on ? "bg-emerald-500" : "bg-stone-300"}`} aria-pressed={on}>
      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
}