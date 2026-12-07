"use client";
import { useState } from "react";

/** One card holding several related lists, one at a time. */
export function TabCard({ title, tabs }: { title: string; tabs: { label: string; body: React.ReactNode }[] }) {
  const [on, setOn] = useState(0);
  return (
    <section className="card pad rep-card">
      <h2 className="h2">{title}</h2>
      <div className="rep-tabs">
        {tabs.map((t, i) => <button key={t.label} type="button" aria-pressed={i === on} onClick={() => setOn(i)}>{t.label}</button>)}
      </div>
      {tabs[on].body}
    </section>
  );
}
