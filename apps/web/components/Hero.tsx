"use client";
import Link from "@/components/Link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { LogoMark } from "./Sidebar";
import { AppIcon } from "./AppIcon";

export interface Slide { over: string; title: string; cta: string; href: string; bg: string; logo?: boolean; img?: string; light?: boolean; connect?: { label: string; items: string[] }; tags?: string[] }

export function Hero({ slides }: { slides: Slide[] }) {
  const root = useRef<HTMLElement>(null);
  const [i, setI] = useState(0);
  const [w, setW] = useState(900);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const moved = useRef(false); // true once a drag passed the click threshold
  const n = slides.length;
  const main = slides.findIndex((s) => !s.logo && !s.img); // the slide that carries the page's h1

  useEffect(() => {
    const f = () => {
      const el = root.current;
      if (!el) return;
      // wide screens: the next slide peeks in on the right; phones: one full-width slide
      const peek = el.clientWidth < 760 ? 0 : Math.round(el.clientWidth * 0.18);
      setW(el.clientWidth - (peek ? peek + 16 : 0));
    };
    f();
    addEventListener("resize", f);
    return () => removeEventListener("resize", f);
  }, []);

  const down = (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
    moved.current = false;
  };

  const move = (e: React.PointerEvent) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const d = e.clientX - s.x;
    if (!moved.current) {
      if (Math.abs(d) < 6) return;
      if (Math.abs(e.clientY - s.y) > Math.abs(d)) { start.current = null; return; } // vertical scroll, not a drag
      moved.current = true;
      setDragging(true);
      try { root.current?.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    }
    // rubber-band at the ends
    const atEdge = (i === 0 && d > 0) || (i === n - 1 && d < 0);
    setDx(atEdge ? d / 3 : d);
  };

  const end = (e: React.PointerEvent) => {
    const s = start.current;
    start.current = null;
    if (!s || !moved.current) return;
    const d = e.clientX - s.x;
    const threshold = Math.min(120, w * 0.15);
    if (d < -threshold && i < n - 1) setI(i + 1);
    else if (d > threshold && i > 0) setI(i - 1);
    setDx(0);
    setDragging(false);
    try { root.current?.releasePointerCapture(e.pointerId); } catch { /* not captured */ }
  };

  const key = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") setI((i - 1 + n) % n);
    if (e.key === "ArrowRight") setI((i + 1) % n);
  };

  return (
    <section
      className={"hero" + (dragging ? " dragging" : "")}
      ref={root}
      aria-roledescription="carousel"
      aria-label="Featured"
      tabIndex={0}
      onKeyDown={key}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      // a drag must not count as a click on the slide's button
      onClickCapture={(e) => { if (moved.current) { e.preventDefault(); e.stopPropagation(); moved.current = false; } }}
      onDragStart={(e) => e.preventDefault()}
    >
      <div
        className="track"
        style={{ transform: `translateX(${-i * (w + 16) + dx}px)`, transition: dragging ? "none" : undefined }}
      >
        {slides.map((s, k) => (
          <div key={k} className={"slide" + (k === i ? " on" : "") + (s.light ? " light" : "")} style={{ width: w, background: s.bg }} aria-hidden={k !== i}>
            <span style={{ position: "absolute", right: -80, top: -60, width: 520, height: 520, borderRadius: "50%", border: "70px solid rgba(255,255,255,.08)" }} />
            <span style={{ position: "absolute", right: 120, bottom: -160, width: 340, height: 340, borderRadius: "50%", background: "rgba(0,0,0,.08)" }} />
            <div className="slide-c">
              {s.img ? (
                <div className="slide-top"><AppIcon className="slide-img" icon={s.img} name={s.over} /><span className="over">{s.over}</span></div>
              ) : s.logo ? (
                <div className="slide-top"><span className="slide-logo"><LogoMark size={28} /></span><span className="over">{s.over}</span></div>
              ) : (
                <span className="over">{s.over}</span>
              )}
              {k === main ? <h1>{s.title}</h1> : <h3>{s.title}</h3>}
              {s.tags && <ul className="slide-tags">{s.tags.map((t) => <li key={t} className="chip sm">{t}</li>)}</ul>}
              {s.connect && (
                <div className="slide-connect"><span>{s.connect.label}</span>{s.connect.items.map((t) => <b key={t} className="chip sm">{t}</b>)}</div>
              )}
              <Link className="sbtn" href={s.href} draggable={false} tabIndex={k === i ? 0 : -1}>{s.cta}</Link>
            </div>
          </div>
        ))}
      </div>
      <div className="arrows">
        <button aria-label="Previous" onClick={() => setI((i - 1 + n) % n)}><Icon n="left" /></button>
        <button aria-label="Next" onClick={() => setI((i + 1) % n)}><Icon n="right" /></button>
      </div>
    </section>
  );
}
