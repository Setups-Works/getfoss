import type { Writeup } from "@/lib/writeups";

/** GetFoss's own overview of an app, from lib/writeups.ts. */
export function AboutApp({ name, w }: { name: string; w: Writeup }) {
  return (
    <section className="card pad o3 about" id="about">
      <h2 className="h2">About <span translate="no">{name}</span></h2>
      {w.about.map((t) => <p key={t}>{t}</p>)}
      <h3>Key features</h3>
      <ul>{w.features.map((t) => <li key={t}>{t}</li>)}</ul>
      <h3>Who it is for</h3>
      <p>{w.who}</p>
      <h3>Getting started</h3>
      <ol>{w.setup.map((t) => <li key={t}>{t}</li>)}</ol>
      <h3>How it compares</h3>
      <p>{w.compare}</p>
      <p className="src">Written for GetFoss from the project’s own documentation. Last reviewed {w.reviewed}.</p>
    </section>
  );
}
