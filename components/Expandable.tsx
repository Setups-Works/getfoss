"use client";
import { useEffect, useRef, useState } from "react";

/** Clamps tall content to `max` px with a fade and a Show more / Show less toggle (only if it overflows). */
export function Expandable({ children, max = 320 }: { children: React.ReactNode; max?: number }) {
  const box = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [tall, setTall] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const check = () => setTall(el.scrollHeight > max + 24);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [max, children]);

  return (
    <div>
      <div
        ref={box}
        className={"expand" + (tall && !open ? " clamped" : "")}
        style={tall && !open ? { maxHeight: max } : undefined}
      >
        {children}
      </div>
      {tall && (
        <button type="button" className="show-more" onClick={() => setOpen(!open)}>
          {open ? "Show less" : "Show more"}
        </button>
      )}
    </div>
  );
}
