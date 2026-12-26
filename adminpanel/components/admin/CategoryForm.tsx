"use client";
import { FormEvent, useState } from "react";
import { adminApi } from "@/lib/adminApi";

const inputClass = "w-full border border-stone-300 rounded-lg px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-indigo-600";

export default function CategoryForm({ onSuccess }: { onSuccess: (msg: string) => void }) {
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [image, setImage] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("name", name.trim());
      if (icon) fd.append("icon", icon);
      if (image) fd.append("image", image);
      await adminApi("/api/categories", { method: "POST", body: fd });
      onSuccess(`Category "${name}" created`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && <p className="bg-rose-50 text-rose-700 text-sm rounded-lg px-4 py-3">{error}</p>}
      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">Category Name *</label>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Lighting" className={inputClass} />
      </div>
      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">Icon (emoji)</label>
        <input value={icon} onChange={(e) => setIcon(e.target.value)} placeholder="💡" className={inputClass} />
      </div>
      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1">Category photo (shown on the website&apos;s home page)</label>
        <input
          type="file"
          accept="image/*"
          onChange={(e) => setImage(e.target.files?.[0] || null)}
          className="block w-full text-sm text-stone-600 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-indigo-50 file:text-indigo-800"
        />
        <p className="text-xs text-stone-500 mt-1.5">Square photo works best. If you skip it, the photo of the first product in this category is used.</p>
      </div>
      <div className="flex justify-end pt-2">
        <button disabled={loading} className="bg-indigo-700 text-white font-semibold px-6 py-2.5 rounded-lg hover:bg-indigo-800 disabled:opacity-60">
          {loading ? "Saving..." : "Create Category"}
        </button>
      </div>
    </form>
  );
}