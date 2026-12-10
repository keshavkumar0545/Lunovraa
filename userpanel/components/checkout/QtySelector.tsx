"use client";

export default function QtySelector({ qty, max, onChange }: { qty: number; max: number; onChange: (q: number) => void }) {
  const limit = Math.max(1, Math.min(max, 20));
  return (
    <div className="flex items-center border border-stone-300 rounded-lg w-fit bg-white">
      <button type="button" disabled={qty <= 1} onClick={() => onChange(qty - 1)} className="px-4 py-2 text-lg disabled:opacity-30">−</button>
      <span className="w-10 text-center font-semibold">{qty}</span>
      <button type="button" disabled={qty >= limit} onClick={() => onChange(qty + 1)} className="px-4 py-2 text-lg disabled:opacity-30">+</button>
    </div>
  );
}