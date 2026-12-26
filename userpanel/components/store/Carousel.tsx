"use client";
import { Children, ReactNode, useRef } from "react";

// Row of cards that scrolls sideways, with ‹ › arrows on computers
export default function Carousel({ children, label }: { children: ReactNode; label: string }) {
  const track = useRef<HTMLDivElement>(null);
  const move = (dir: 1 | -1) => {
    const el = track.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };

  return (
    <div className="lv-carousel" aria-label={label}>
      <button className="lv-arrow lv-arrow-l" onClick={() => move(-1)} aria-label="Previous">‹</button>
      <div className="lv-track" ref={track}>
        {Children.map(children, (child) => <div className="lv-slot">{child}</div>)}
      </div>
      <button className="lv-arrow lv-arrow-r" onClick={() => move(1)} aria-label="Next">›</button>
    </div>
  );
}
