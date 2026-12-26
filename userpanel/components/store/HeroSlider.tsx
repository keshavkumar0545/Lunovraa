"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

export type Slide = { title: string; text: string; cta: string; href: string; image: string; tone: string };

// Full-width hero that changes every 6 seconds (same look as the LUNOVRA demo)
export default function HeroSlider({ slides }: { slides: Slide[] }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => setActive((i) => (i + 1) % slides.length), 6000);
    return () => clearInterval(t);
  }, [slides.length, active]);

  return (
    <section className="lv-hero" aria-roledescription="carousel" aria-label="Featured collections">
      {slides.map((s, i) => (
        <div
          key={s.title}
          className={`lv-slide ${i === active ? "lv-active" : ""}`}
          style={{ background: s.tone }}
          aria-hidden={i !== active}
        >
          <img className="lv-slide-photo" src={s.image} alt="" />
          <div className="lv-slide-inner">
            {i === 0 ? <h1>{s.title}</h1> : <h2 className="lv-slide-h">{s.title}</h2>}
            <p>{s.text}</p>
            <Link href={s.href} className="lv-btn" tabIndex={i === active ? 0 : -1}>{s.cta}</Link>
          </div>
        </div>
      ))}
      {slides.length > 1 && (
        <div className="lv-dots">
          {slides.map((s, i) => (
            <button key={s.title} className={i === active ? "lv-on" : ""} onClick={() => setActive(i)} aria-label={`Show slide ${i + 1}`} />
          ))}
        </div>
      )}
    </section>
  );
}
