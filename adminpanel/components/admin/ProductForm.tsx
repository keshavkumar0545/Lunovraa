"use client";
import { ChangeEvent, FormEvent, useEffect, useState } from "react";
import { adminApi } from "@/lib/adminApi";
import { Category, Product } from "@/lib/api";

type PickedImage = { file: File; preview: string };

type Props = {
  product?: Product; // pass a product to EDIT it, leave empty to CREATE a new one
  onSuccess: (msg: string) => void;
  onCancel?: () => void;
};

const MAX_IMAGES = 5;
const MAX_SIZE = 5 * 1024 * 1024;
const inputClass = "w-full border border-stone-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-600";
const labelClass = "block text-sm font-medium text-stone-700 mb-1";

const formFrom = (p?: Product) => ({
  name: p?.name || "",
  description: p?.description || "",
  price: p ? String(p.price) : "",
  oldPrice: p?.oldPrice ? String(p.oldPrice) : "",
  category: p?.category?._id || "",
  stock: p ? String(p.stock) : "",
  material: p?.material || "",
  dimensions: p?.dimensions || "",
  color: p?.color || "",
  isFeatured: !!p?.isFeatured,
  isActive: p ? p.isActive !== false : true,
});

export default function ProductForm({ product, onSuccess, onCancel }: Props) {
  const isEdit = !!product;
  const [form, setForm] = useState(() => formFrom(product));
  const [existing, setExisting] = useState(product?.images || []); // images already on Cloudinary
  const [removed, setRemoved] = useState<string[]>([]); // public_ids to delete on save
  const [images, setImages] = useState<PickedImage[]>([]); // new images to upload
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    adminApi<Category[]>("/api/categories").then(setCategories).catch(() => setError("Could not load categories"));
  }, []);

  const totalImages = existing.length + images.length;

  const handleChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setForm((prev) => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
  };

  const handleImages = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const valid = files.filter((f) => f.type.startsWith("image/") && f.size <= MAX_SIZE);
    if (valid.length < files.length) setError("Some files were skipped (only images up to 5 MB)");
    const room = MAX_IMAGES - totalImages;
    setImages((prev) => [...prev, ...valid.slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file) }))]);
    e.target.value = "";
  };

  const removeNewImage = (index: number) => {
    setImages((prev) => {
      URL.revokeObjectURL(prev[index].preview);
      return prev.filter((_, i) => i !== index);
    });
  };

  const removeExistingImage = (publicId: string) => {
    setExisting((prev) => prev.filter((img) => img.public_id !== publicId));
    setRemoved((prev) => [...prev, publicId]);
  };

  const price = Number(form.price);
  const oldPrice = Number(form.oldPrice);
  const discount = price > 0 && oldPrice > price ? Math.round(((oldPrice - price) / oldPrice) * 100) : 0;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!form.category) return setError("Please select a category");
    if (totalImages === 0) return setError("Please add at least one product image");
    if (form.oldPrice && oldPrice <= price) return setError("MRP (old price) must be higher than the selling price");

    setLoading(true);
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        // when editing, also send empty values so a cleared field is saved as empty
        if (isEdit || value !== "") fd.append(key, String(value));
      });
      images.forEach((img) => fd.append("images", img.file));
      removed.forEach((id) => fd.append("removeImages", id));

      if (isEdit) await adminApi(`/api/products/${product._id}`, { method: "PUT", body: fd });
      else await adminApi("/api/products", { method: "POST", body: fd });

      images.forEach((img) => URL.revokeObjectURL(img.preview));
      onSuccess(`Product "${form.name}" ${isEdit ? "updated" : "created"}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save product");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-lg px-4 py-3">{error}</p>}

      <section className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-indigo-700">Basic Information</h3>
        <div>
          <label className={labelClass}>Product Name *</label>
          <input name="name" required value={form.name} onChange={handleChange} placeholder="e.g. Ceramic Flower Vase" className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Description</label>
          <textarea name="description" rows={5} value={form.description} onChange={handleChange} placeholder="Full description customers will read on the Buy Now page..." className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>Category *</label>
          <select name="category" value={form.category} onChange={handleChange} className={inputClass}>
            <option value="">Select a category</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.icon} {c.name}</option>)}
          </select>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-indigo-700">Pricing &amp; Stock</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Selling Price (₹) *</label>
            <input name="price" type="number" min="1" required value={form.price} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>MRP / Old Price (₹)</label>
            <input name="oldPrice" type="number" min="0" value={form.oldPrice} onChange={handleChange} className={inputClass} />
          </div>
          <div>
            <label className={labelClass}>Stock Quantity *</label>
            <input name="stock" type="number" min="0" required value={form.stock} onChange={handleChange} className={inputClass} />
          </div>
        </div>
        {discount > 0 && <p className="text-sm text-emerald-700 bg-emerald-50 inline-block px-3 py-1 rounded-full">Customers will see {discount}% OFF</p>}
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-indigo-700">Product Details</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <input name="material" value={form.material} onChange={handleChange} placeholder="Material (Ceramic, Wood...)" className={inputClass} />
          <input name="dimensions" value={form.dimensions} onChange={handleChange} placeholder="Dimensions (30 x 15 cm)" className={inputClass} />
          <input name="color" value={form.color} onChange={handleChange} placeholder="Color" className={inputClass} />
        </div>
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <input type="checkbox" name="isFeatured" checked={form.isFeatured} onChange={handleChange} className="w-5 h-5 accent-indigo-700" />
          <span className="text-stone-700">Show in <b>Trending Decor</b> on the home page</span>
        </label>
        {isEdit && (
          <label className="flex items-center gap-3 cursor-pointer select-none">
            <input type="checkbox" name="isActive" checked={form.isActive} onChange={handleChange} className="w-5 h-5 accent-indigo-700" />
            <span className="text-stone-700">Visible in the shop <span className="text-stone-400">(untick to hide without deleting)</span></span>
          </label>
        )}
      </section>

      <section className="space-y-3">
        <h3 className="text-sm font-semibold uppercase tracking-wide text-indigo-700">
          Images * <span className="text-stone-400 normal-case font-normal">({totalImages}/{MAX_IMAGES}, first is the main image)</span>
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {existing.map((img, i) => (
            <div key={img.public_id} className="relative aspect-square">
              <img src={img.url} alt="" className="w-full h-full object-cover rounded-lg border" />
              {i === 0 && <span className="absolute bottom-1 left-1 bg-indigo-700 text-white text-[10px] px-1.5 py-0.5 rounded">MAIN</span>}
              <button type="button" onClick={() => removeExistingImage(img.public_id)} className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white text-xs" title="Remove image">✕</button>
            </div>
          ))}
          {images.map((img, i) => (
            <div key={img.preview} className="relative aspect-square">
              <img src={img.preview} alt="" className="w-full h-full object-cover rounded-lg border-2 border-emerald-400" />
              {existing.length === 0 && i === 0 && <span className="absolute bottom-1 left-1 bg-indigo-700 text-white text-[10px] px-1.5 py-0.5 rounded">MAIN</span>}
              {isEdit && <span className="absolute top-1 left-1 bg-emerald-600 text-white text-[10px] px-1.5 py-0.5 rounded">NEW</span>}
              <button type="button" onClick={() => removeNewImage(i)} className="absolute top-1 right-1 w-6 h-6 rounded-full bg-black/60 text-white text-xs">✕</button>
            </div>
          ))}
          {totalImages < MAX_IMAGES && (
            <label className="aspect-square border-2 border-dashed border-stone-300 rounded-lg flex flex-col items-center justify-center text-stone-500 cursor-pointer hover:border-indigo-600 hover:text-indigo-700">
              <span className="text-2xl">＋</span>
              <span className="text-xs">Add images</span>
              <input type="file" accept="image/*" multiple onChange={handleImages} className="hidden" />
            </label>
          )}
        </div>
      </section>

      <div className="flex justify-end gap-3 pt-4 border-t border-stone-200">
        {onCancel && (
          <button type="button" onClick={onCancel} className="border border-stone-300 text-stone-700 px-6 py-2.5 rounded-lg hover:bg-stone-100">
            Cancel
          </button>
        )}
        <button disabled={loading} className="bg-indigo-700 text-white font-semibold px-8 py-2.5 rounded-lg hover:bg-indigo-800 disabled:opacity-60">
          {loading ? (images.length ? "Uploading..." : "Saving...") : isEdit ? "Save Changes" : "Create Product"}
        </button>
      </div>
    </form>
  );
}