"use client";
import { ReactNode, useEffect } from "react";
import Icon from "./Icon";

// Panel that slides in from the right (used for order details)
export default function Drawer({ title, subtitle, onClose, children }: { title: ReactNode; subtitle?: ReactNode; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-[100] flex justify-end">
      <div className="absolute inset-0 bg-stone-900/40" onClick={onClose} />
      <div className="relative w-full max-w-2xl h-full bg-stone-50 shadow-2xl flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-4 bg-white border-b border-stone-200">
          <div>
            <div className="text-lg font-semibold text-stone-900">{title}</div>
            {subtitle && <div className="text-sm text-stone-500 mt-0.5">{subtitle}</div>}
          </div>
          <button onClick={onClose} className="p-2 rounded-lg text-stone-500 hover:bg-stone-100" aria-label="Close">
            <Icon name="close" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-5">{children}</div>
      </div>
    </div>
  );
}