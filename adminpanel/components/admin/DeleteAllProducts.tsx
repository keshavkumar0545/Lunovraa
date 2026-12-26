"use client";
import { useState } from "react";
import Icon from "./Icon";
import Modal from "./Modal";
import { adminApi } from "@/lib/adminApi";
import { ProductList } from "@/lib/api";

const CONFIRM_WORD = "DELETE";

// "Delete all products" button. Uses the normal admin APIs only:
// it lists every product (hidden ones too), then deletes them one by one
// (the backend also removes each product's images from Cloudinary).
// Orders are not touched: old orders keep their own copy of name, image and price.
export default function DeleteAllProducts({ total, onDone }: { total: number; onDone: (deleted: number, failed: number) => void }) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState("");

  const close = () => {
    if (running) return; // don't close in the middle
    setOpen(false);
    setTyped("");
    setError("");
  };

  const run = async () => {
    setRunning(true);
    setError("");
    try {
      // 1. Collect every product id first (deleting while paging would skip some)
      const ids: string[] = [];
      for (let page = 1; ; page++) {
        const data = await adminApi<ProductList>(`/api/products/admin/list?page=${page}&limit=100`);
        ids.push(...data.products.map((p) => p._id));
        if (page >= data.pages || data.products.length === 0) break;
      }
      setProgress({ done: 0, total: ids.length });

      // 2. Delete them one by one
      let failed = 0;
      for (let i = 0; i < ids.length; i++) {
        try {
          await adminApi(`/api/products/${ids[i]}`, { method: "DELETE" });
        } catch {
          failed++;
        }
        setProgress({ done: i + 1, total: ids.length });
      }
      setRunning(false);
      setOpen(false);
      setTyped("");
      onDone(ids.length - failed, failed);
    } catch (err) {
      setRunning(false);
      setError(err instanceof Error ? err.message : "Could not delete products");
    }
  };

  const percent = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        disabled={total === 0}
        className="inline-flex items-center gap-2 text-sm font-medium text-rose-700 border border-rose-200 bg-white hover:bg-rose-50 px-4 py-2.5 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition"
      >
        <Icon name="trash" className="w-4 h-4" /> Delete all products
      </button>

      {open && (
        <Modal title="Delete all products" onClose={close}>
          <div className="space-y-5">
            <div className="flex gap-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl p-4 text-sm leading-relaxed">
              <Icon name="alert" className="w-5 h-5 mt-0.5" />
              <div>
                <p className="font-semibold">This deletes all {total} products and their photos. It cannot be undone.</p>
                <p className="mt-1 text-rose-700">Categories, customers and orders stay. Old orders keep their own copy of each product&apos;s name, photo and price.</p>
              </div>
            </div>

            {running ? (
              <div>
                <div className="flex justify-between text-sm text-stone-600 mb-2">
                  <span>{progress.total ? `Deleting… ${progress.done} of ${progress.total}` : "Finding products…"}</span>
                  <span>{percent}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-stone-100 overflow-hidden">
                  <div className="h-full bg-rose-500 transition-all" style={{ width: `${percent}%` }} />
                </div>
                <p className="text-xs text-stone-500 mt-3">Keep this page open until it finishes.</p>
              </div>
            ) : (
              <>
                <label className="block text-sm text-stone-700">
                  Type <b className="font-mono text-rose-700">{CONFIRM_WORD}</b> to confirm
                  <input
                    autoFocus
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    className="mt-2 w-full border border-stone-300 rounded-lg px-4 py-2.5 font-mono focus:outline-none focus:ring-2 focus:ring-rose-200 focus:border-rose-400"
                    placeholder={CONFIRM_WORD}
                  />
                </label>
                {error && <p className="bg-rose-50 text-rose-700 rounded-lg px-4 py-3 text-sm">{error}</p>}
                <div className="flex justify-end gap-3">
                  <button onClick={close} className="px-4 py-2.5 text-sm rounded-lg border border-stone-300 hover:bg-stone-50">Cancel</button>
                  <button
                    onClick={run}
                    disabled={typed.trim() !== CONFIRM_WORD}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Icon name="trash" className="w-4 h-4" /> Delete all {total} products
                  </button>
                </div>
              </>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
