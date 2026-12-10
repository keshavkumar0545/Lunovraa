"use client";
import { useState } from "react";
import { PLACEHOLDER_IMG } from "@/lib/api";

export default function ImageGallery({ images, name }: { images: { url: string }[]; name: string }) {
  const list = images?.length ? images : [{ url: PLACEHOLDER_IMG }];
  const [active, setActive] = useState(0);

  return (
    <div>
      <div className="bg-white rounded-2xl overflow-hidden shadow-sm">
        <img src={list[active].url} alt={name} className="w-full aspect-square object-cover" />
      </div>
      {list.length > 1 && (
        <div className="grid grid-cols-5 gap-3 mt-4">
          {list.map((img, i) => (
            <button
              key={img.url + i}
              onClick={() => setActive(i)}
              className={`rounded-lg overflow-hidden border-2 ${i === active ? "border-amber-700" : "border-transparent"}`}
            >
              <img src={img.url} alt="" className="w-full aspect-square object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}