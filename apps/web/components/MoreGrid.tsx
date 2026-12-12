"use client";
import { useState } from "react";
import type { App } from "@/lib/github";
import type { PlatformId } from "@/lib/platforms";
import { AppTile } from "./AppTile";

/** Shows the list a page at a time. */
export function MoreGrid({ apps, platform, empty, step = 48 }: { apps: App[]; platform?: PlatformId; empty?: string; step?: number }) {
  const [n, setN] = useState(step);
  const left = apps.length - n;
  return (
    <>
      {apps.length === 0 && empty && <div className="empty">{empty}</div>}
      <div className="grid">{apps.slice(0, n).map((a) => <AppTile key={a.fullName} app={a} platform={platform} />)}</div>
      {left > 0 && (
        <div style={{ textAlign: "center", marginTop: 24 }}>
          <button type="button" className="btn-more" onClick={() => setN(n + step)}>Load more ({left} left)</button>
        </div>
      )}
    </>
  );
}
