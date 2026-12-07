"use client";
import { useState } from "react";
import { Icon } from "./Icon";

export function CopyCommand({ manager, cmd }: { manager: string; cmd: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(cmd);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch { /* clipboard blocked */ }
  }
  return (
    <div className="cmd">
      <span className="mgr">{manager}</span>
      <code title={cmd}>{cmd}</code>
      <button type="button" onClick={copy} aria-label={done ? "Copied" : `Copy ${manager} command`}>
        {done ? <Icon n="shield" size={18} /> : <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>}
        <span>{done ? "Copied" : "Copy"}</span>
      </button>
    </div>
  );
}

/** Big primary button for CLI/package apps: copies the first install command. */
export function CopyPrimary({ cmd, label = "Copy install command" }: { cmd: string; label?: string }) {
  const [done, setDone] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(cmd);
      setDone(true);
      setTimeout(() => setDone(false), 1600);
    } catch { /* clipboard blocked */ }
  }
  return (
    <button type="button" className="btn-dl btn-cmd" onClick={copy} title={cmd}>
      <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="11" height="11" rx="2" /><path d="M5 15V6a2 2 0 0 1 2-2h9" /></svg>
      <span className="bc"><b>{done ? "Copied!" : label}</b><code>{cmd}</code></span>
    </button>
  );
}
