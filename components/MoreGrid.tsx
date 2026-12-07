"use client";
import { useEffect, useRef, useState } from "react";
import type { App } from "@/lib/github";
import type { PlatformId } from "@/lib/platforms";
import { AppTile } from "./AppTile";

/**
 * Shows the list a page at a time; once it is used up, "Load more" pulls NEW apps straight from
 * GitHub (/api/more) that are not listed yet: for a platform, or for a category (`category`).
 * `live` fetches the first GitHub page in the background on mount and appends it (category pages).
 */
export function MoreGrid({ apps, platform, category, live = false, empty, step = 48 }: { apps: App[]; platform?: PlatformId; category?: string; live?: boolean; empty?: string; step?: number }) {
  const source = category ? `category=${category}${platform ? `&platform=${platform}` : ""}` : platform ? `platform=${platform}` : "";
  const [list, setList] = useState(apps);
  const [n, setN] = useState(step);
  const [page, setPage] = useState(1);
  const [end, setEnd] = useState(!source);
  const [bg, setBg] = useState(live && !!source); // background fetch of the first live page
  const started = useRef(false);

  useEffect(() => {
    if (!live || !source || started.current) return;
    started.current = true;
    fetch(`/api/more?${source}&page=1`)
      .then((r) => r.json())
      .then((r) => {
        if (r.error) return;
        setList((have) => {
          const seen = new Set(have.map((a) => a.fullName));
          return [...have, ...(r.apps as App[]).filter((a) => !seen.has(a.fullName))];
        });
        setPage(2);
        setEnd(!!r.end);
      })
      .catch(() => {})
      .finally(() => setBg(false));
  }, [live, source]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(false);

  async function more() {
    if (n < list.length || !source) return setN(n + step);
    setBusy(true); setErr(false);
    let p = page, have = list, got = 0, done = false;
    try {
      // keep paging until we find some new apps (many results have no release for this platform)
      while (got === 0 && !done && p <= page + 7) {
        const r = await (await fetch(`/api/more?${source}&page=${p}`)).json();
        if (r.error) { setErr(true); break; }
        const seen = new Set(have.map((a) => a.fullName));
        const add = (r.apps as App[]).filter((a) => !seen.has(a.fullName));
        have = [...have, ...add]; got += add.length; done = !!r.end; p++;
      }
      setList(have); setPage(p); setEnd(done || p > 10); setN(n + (got || step));
    } catch { setErr(true); }
    setBusy(false);
  }

  const left = list.length - n;
  return (
    <>
      {list.length === 0 && !bg && empty && <div className="empty">{empty}</div>}
      {bg && <p className="live-note">Finding more apps on GitHub…</p>}
      <div className="grid">{list.slice(0, n).map((a) => <AppTile key={a.fullName} app={a} platform={platform} />)}</div>
      {(left > 0 || !end) && !bg && (
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <button type="button" className="btn-more" onClick={more} disabled={busy}>
            {busy ? "Loading new apps…" : left > 0 ? `Load more (${left} left)` : "Load new apps"}
          </button>
          {err && <p style={{ marginTop: 8, fontSize: 14 }}>Couldn’t reach GitHub just now (rate limit). Try again in a minute.</p>}
        </div>
      )}
      {end && left <= 0 && source && <p style={{ textAlign: "center", marginTop: 24, fontSize: 14 }}>That’s everything we found for now.</p>}
    </>
  );
}
