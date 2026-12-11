"use client";

export default function QtySelector({ qty, max, onChange }: { qty: number; max: number; onChange: (q: number) => void }) {
  const limit = Math.max(1, Math.min(max, 20));
  return (
    <div className="flex items-center border border-linen rounded-full w-fit bg-white">
      <button type="button" disabled={qty <= 1} onClick={() => onChange(qty - 1)} className="w-10 h-10 text-lg rounded-full hover:bg-sand disabled:opacity-30" aria-label="Decrease">−</button>
      <span className="w-8 text-center font-medium">{qty}</span>
      <button type="button" disabled={qty >= limit} onClick={() => onChange(qty + 1)} className="w-10 h-10 text-lg rounded-full hover:bg-sand disabled:opacity-30" aria-label="Increase">+</button>
    </div>
  );
}