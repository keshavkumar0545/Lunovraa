"use client";
import { useState } from "react";
import { PLACEHOLDER_IMG } from "@/lib/api";

export default function ImageGallery({ images, name }: { images: { url: string }[]; name: string }) {
  const list = images?.length ? images : [{ url: PLACEHOLDER_IMG }];
  const [active, setActive] = useState(0);

  return (
    <div className="flex flex-col-reverse sm:flex-row sm:items-start gap-4">
      {list.length > 1 && (
        <div className="no-scrollbar flex sm:flex-col gap-3 overflow-auto sm:w-20 shrink-0">
          {list.map((img, i) => (
            <button
              key={img.url + i}
              onClick={() => setActive(i)}
              className={`shrink-0 w-16 sm:w-20 rounded-xl overflow-hidden border-2 transition ${i === active ? "border-ink" : "border-transparent opacity-70 hover:opacity-100"}`}
            >
              <img src={img.url} alt="" className="w-full aspect-square object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="flex-1 bg-sand rounded-3xl overflow-hidden">
        <img src={list[active].url} alt={name} className="w-full aspect-square object-cover" />
      </div>
    </div>
  );
}