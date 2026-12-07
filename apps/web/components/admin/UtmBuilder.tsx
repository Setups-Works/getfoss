"use client";
import { useState } from "react";

/** Builds a campaign link; visits through it show up under "Campaigns" on the Analytics page. */
export function UtmBuilder({ base }: { base: string }) {
  const [url, setUrl] = useState(base);
  const [s, setS] = useState("");
  const [m, setM] = useState("");
  const [c, setC] = useState("");
  const [done, setDone] = useState(false);
  let out = "";
  try {
    const u = new URL(url);
    if (s) u.searchParams.set("utm_source", s);
    if (m) u.searchParams.set("utm_medium", m);
    if (c) u.searchParams.set("utm_campaign", c);
    out = u.toString();
  } catch { out = ""; }
  return (
    <div className="adm-form">
      <label htmlFor="u-url">Page URL</label>
      <input id="u-url" value={url} onChange={(e) => setUrl(e.target.value)} />
      <div className="adm-3">
        <div><label htmlFor="u-s">Source</label><input id="u-s" value={s} onChange={(e) => setS(e.target.value)} placeholder="twitter" /></div>
        <div><label htmlFor="u-m">Medium</label><input id="u-m" value={m} onChange={(e) => setM(e.target.value)} placeholder="social" /></div>
        <div><label htmlFor="u-c">Campaign</label><input id="u-c" value={c} onChange={(e) => setC(e.target.value)} placeholder="launch" /></div>
      </div>
      <div className="adm-copy">
        <input readOnly value={out || "Enter a valid URL"} aria-label="Tracked link" onFocus={(e) => e.currentTarget.select()} />
        <button type="button" className="btn-2" disabled={!out} onClick={() => { navigator.clipboard.writeText(out); setDone(true); setTimeout(() => setDone(false), 1500); }}>{done ? "Copied" : "Copy"}</button>
      </div>
    </div>
  );
}
