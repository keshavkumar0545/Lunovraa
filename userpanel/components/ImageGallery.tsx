"use client";
import { useState } from "react";
import { PLACEHOLDER_IMG } from "@/lib/api";

// Main photo with ❮ ❯ arrows, a "1 / 5" counter and thumbnails (same look as the LUNOVRA demo)
export default function ImageGallery({ images, name }: { images: { url: string }[]; name: string }) {
  const list = images?.length ? images : [{ url: PLACEHOLDER_IMG }];
  const [active, setActive] = useState(0);
  const go = (step: number) => setActive((i) => (i + step + list.length) % list.length);

  return (
    <div>
      <div className="lv-gallery-main">
        <img src={list[active].url} alt={`${name}, photo ${active + 1}`} />
        {list.length > 1 && (
          <>
            <button className="lv-gallery-nav lv-gallery-prev" onClick={() => go(-1)} aria-label="Previous photo">‹</button>
            <button className="lv-gallery-nav lv-gallery-next" onClick={() => go(1)} aria-label="Next photo">›</button>
            <span className="lv-gallery-count">{active + 1} / {list.length}</span>
          </>
        )}
      </div>
      {list.length > 1 && (
        <div className="lv-thumbs">
          {list.slice(0, 10).map((img, i) => (
            <button key={img.url + i} className={`lv-thumb ${i === active ? "lv-selected" : ""}`} onClick={() => setActive(i)} aria-label={`Show photo ${i + 1}`}>
              <img src={img.url} alt="" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
