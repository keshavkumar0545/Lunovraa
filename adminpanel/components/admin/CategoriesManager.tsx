"use client";
import { useEffect, useState } from "react";
import { btnPrimary, Card } from "./AdminShell";
import CategoryForm from "./CategoryForm";
import Icon from "./Icon";
import Modal from "./Modal";
import { adminApi } from "@/lib/adminApi";
import { Category } from "@/lib/api";

export default function CategoriesManager({ onChanged }: { onChanged?: () => void }) {
  const [categories, setCategories] = useState<Category[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    adminApi<Category[]>("/api/categories")
      .then((d) => !cancelled && setCategories(d))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : "Could not load categories"));
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 3000);
  };

  const [busyId, setBusyId] = useState("");

  // Upload a new photo (file) or go back to the website's default photo (null)
  const setPhoto = async (c: Category, file: File | null) => {
    if (!file && !confirm(`Remove the photo of "${c.name}"? The website's default photo will be used again.`)) return;
    setError("");
    setBusyId(c._id);
    try {
      const fd = new FormData();
      if (file) fd.append("image", file);
      await adminApi(`/api/categories/${c._id}/image`, { method: "PUT", body: fd });
      flash(file ? `Photo of "${c.name}" updated` : `Photo of "${c.name}" removed`);
      setReloadKey((k) => k + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the photo");
    } finally {
      setBusyId("");
    }
  };

  const remove = async (c: Category) => {
    if (!confirm(`Delete the category "${c.name}"?`)) return;
    setError("");
    try {
      await adminApi(`/api/categories/${c._id}`, { method: "DELETE" });
      flash(`"${c.name}" deleted`);
      setReloadKey((k) => k + 1);
      onChanged?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete category");
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-stone-500">{categories ? `${categories.length} categories` : "Loading..."}</p>
        <button onClick={() => setAdding(true)} className={btnPrimary}><Icon name="plus" className="w-4 h-4" /> Add Category</button>
      </div>

      <p className="flex gap-2 text-sm text-stone-600 bg-indigo-50/60 border border-indigo-100 rounded-xl px-4 py-3">
        <Icon name="info" className="w-4 h-4 mt-0.5 text-indigo-600" />
        <span>A category appears on the website (home page, menu and shop filters) only when it has at least one product. Use &quot;Change photo&quot; to pick its photo; without one the website uses its default collection photo or the first product&apos;s photo.</span>
      </p>

      {notice && <p className="bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-lg px-4 py-2 text-sm">✓ {notice}</p>}
      {error && <p className="bg-rose-50 text-rose-700 border border-rose-200 rounded-lg px-4 py-2 text-sm">{error}</p>}

      {categories && categories.length === 0 && (
        <Card className="p-12 text-center text-stone-500">No categories yet. Add your first one, e.g. “Lighting”.</Card>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {categories?.map((c) => (
          <Card key={c._id} className="overflow-hidden group">
            <div className="h-28 bg-gradient-to-br from-indigo-50 via-stone-50 to-indigo-100 flex items-center justify-center relative">
              {c.image?.url ? (
                <img src={c.image.url} alt="" className="absolute inset-0 w-full h-full object-cover" />
              ) : (
                <span className="w-14 h-14 rounded-full bg-white/80 ring-1 ring-indigo-200 text-indigo-700 font-display text-2xl flex items-center justify-center shadow-sm">
                  {c.name.charAt(0).toUpperCase()}
                </span>
              )}
            </div>
            <div className="p-4 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-stone-900 truncate">{c.name}</p>
                <p className="text-xs text-stone-500">{c.productCount ?? 0} product{c.productCount === 1 ? "" : "s"} · /{c.slug}</p>
                <p className={`text-[11px] font-medium mt-1 ${c.productCount ? "text-emerald-700" : "text-stone-400"}`}>{c.productCount ? "● Shown on website" : "○ Hidden (no products)"}</p>
              </div>
              <button onClick={() => remove(c)} title="Delete category" className="p-2 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50">
                <Icon name="trash" className="w-4 h-4" />
              </button>
            </div>
            <div className="px-4 pb-4 flex items-center gap-3 text-sm">
              <label className={`inline-flex items-center gap-1.5 font-medium text-indigo-700 hover:text-indigo-900 cursor-pointer ${busyId === c._id ? "opacity-50 pointer-events-none" : ""}`}>
                <Icon name="edit" className="w-4 h-4" />
                {busyId === c._id ? "Uploading..." : "Change photo"}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) setPhoto(c, file);
                  }}
                />
              </label>
              {c.image?.url && busyId !== c._id && (
                <button onClick={() => setPhoto(c, null)} className="text-stone-500 hover:text-rose-600">Use default</button>
              )}
            </div>
          </Card>
        ))}
      </div>

      {adding && (
        <Modal title="Add Category" onClose={() => setAdding(false)}>
          <CategoryForm
            onSuccess={(msg) => {
              setAdding(false);
              flash(msg);
              setReloadKey((k) => k + 1);
              onChanged?.();
            }}
          />
        </Modal>
      )}
    </div>
  );
}