"use client";
import Link from "@/components/Link";
import { useBarePath } from "@/lib/useLocale";
import { Icon } from "./Icon";

// app/layout.tsx reads this key before the first paint, so a closed bar never flashes up
const KEY = "gf-sponsor-bar";

/** A strip above every page asking visitors to help pay for the server. */
export function SponsorBar() {
  if (useBarePath() === "/sponsor") return null;
  const close = () => {
    document.documentElement.dataset.nobar = "";
    try { localStorage.setItem(KEY, String(Date.now())); } catch { /* private mode: closed until reload */ }
  };
  return (
    <aside className="sponsor-bar" aria-label="Sponsor GetFoss">
      <Link href="/sponsor">
        <em>Urgent</em>
        <span>Our free server limit is almost used up. The site may go offline soon.</span>
        <b><Icon n="heart" filled size={14} />Sponsor</b>
      </Link>
      <button type="button" onClick={close} aria-label="Close"><Icon n="close" size={18} /></button>
    </aside>
  );
}
