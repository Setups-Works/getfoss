"use client";
import { useState } from "react";
import type { App } from "@/lib/github";
import type { PlatformId } from "@/lib/platforms";
import { AppTile } from "./AppTile";

/**
 * Shows the catalog a page at a time; once it is used up, "Load more" pulls NEW apps
 * for this platform straight from GitHub (/api/more) that are not in the catalog yet.
 */
export function MoreGrid({ apps, platform, step = 48 }: { apps: App[]; platform: PlatformId; step?: number }) {
  const [list, setList] = useState(apps);
  const [n, setN] = useState(step);
  const [page, setPage] = useState(1);
  const [end, setEnd] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  async function more() {
    if (n < list.length) return setN(n + step);
    setBusy(true); setErr(false);
    let p = page, have = list, got = 0, done = false;
    try {
      // keep paging until we find some new apps (many results have no release for this platform)
      while (got === 0 && !done && p <= 8) {
        const r = await (await fetch(`/api/more?platform=${platform}&page=${p}`)).json();
        if (r.error) { setErr(true); break; }
        const seen = new Set(have.map((a) => a.fullName));
        const add = (r.apps as App[]).filter((a) => !seen.has(a.fullName));
        have = [...have, ...add]; got += add.length; done = !!r.end; p++;
      }
      setList(have); setPage(p); setEnd(done || p > 8); setN(n + (got || step));
    } catch { setErr(true); }
    setBusy(false);
  }

  const left = list.length - n;
  return (
    <>
      <div className="grid">{list.slice(0, n).map((a) => <AppTile key={a.fullName} app={a} platform={platform} />)}</div>
      {(left > 0 || !end) && (
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <button type="button" className="btn-more" onClick={more} disabled={busy}>
            {busy ? "Loading new apps…" : left > 0 ? `Load more (${left} left)` : "Load new apps"}
          </button>
          {err && <p style={{ marginTop: 8, fontSize: 14 }}>Couldn’t reach GitHub just now (rate limit). Try again in a minute.</p>}
        </div>
      )}
      {end && left <= 0 && <p style={{ textAlign: "center", marginTop: 24, fontSize: 14 }}>That’s everything we found for now.</p>}
    </>
  );
}
