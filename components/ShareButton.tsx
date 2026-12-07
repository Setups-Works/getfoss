"use client";
import { useState } from "react";
import { Icon } from "./Icon";

export function ShareButton({ title }: { title: string }) {
  const [done, setDone] = useState(false);
  async function share() {
    const url = location.href;
    try {
      if (navigator.share) await navigator.share({ title, url });
      else {
        await navigator.clipboard.writeText(url);
        setDone(true);
        setTimeout(() => setDone(false), 1600);
      }
    } catch { /* user cancelled */ }
  }
  return (
    <button type="button" className="share-btn" onClick={share} aria-label={done ? "Link copied" : "Share"} title={done ? "Link copied" : "Share"}>
      <Icon n={done ? "shield" : "share"} />
    </button>
  );
}
