"use client";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { ago, bytes } from "@/lib/format";
import { Markdown } from "./Markdown";
import { Expandable } from "./Expandable";

interface Rel {
  tag: string; name: string; date: string; prerelease: boolean; notes: string;
  downloads: { platform: string; label: string; name: string; size: number; url: string }[];
  other: { name: string; size: number; url: string }[];
}

export function ReleasesModal({ repo, repoUrl }: { repo: string; repoUrl: string }) {
  const [open, setOpen] = useState(false);
  const [rels, setRels] = useState<Rel[] | null>(null);
  const [err, setErr] = useState("");

  const close = useCallback(() => setOpen(false), []);

  // load on first open
  useEffect(() => {
    if (!open || rels) return;
    setErr("");
    fetch(`/api/releases?repo=${encodeURIComponent(repo)}`)
      .then((r) => r.json())
      .then((d) => (Array.isArray(d) ? setRels(d) : setErr(d.error ?? "Couldn’t load releases.")))
      .catch(() => setErr("Couldn’t load releases."));
  }, [open, rels, repo]);

  // Esc to close + lock page scroll
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && close();
    addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [open, close]);

  const firstStable = rels?.findIndex((r) => !r.prerelease) ?? -1;

  return (
    <>
      <button type="button" className="btn-2" onClick={() => setOpen(true)} aria-haspopup="dialog">All releases</button>
      {open && createPortal(
        <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && close()}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="All releases">
            <div className="modal-h">
              <h2>All releases</h2>
              <button type="button" className="modal-x" onClick={close} aria-label="Close"><Icon n="close" /></button>
            </div>

            <div className="modal-b">
              <p className="sec-releases">Only the latest release’s main downloads are scanned for malware. Older releases and other files are not.</p>
              {!rels && !err && <div className="modal-msg">Loading releases…</div>}
              {err && <div className="modal-msg">{err}</div>}
              {rels?.length === 0 && <div className="modal-msg">This project hasn’t published any releases.</div>}

              {rels?.map((r, i) => (
                <section className="rel-item" key={r.tag}>
                  <div className="rel-top">
                    <b>{r.name !== r.tag && r.name ? `${r.tag} · ${r.name}` : r.tag}</b>
                    {i === firstStable && <span className="pill ok">Latest</span>}
                    {r.prerelease && <span className="pill">Pre-release</span>}
                    {r.date && <span className="rel-date">{ago(r.date)}</span>}
                  </div>

                  {r.notes.trim() && <Expandable max={140}><Markdown>{r.notes}</Markdown></Expandable>}

                  {r.downloads.map((d) => (
                    <a key={d.platform} className="dl-row" href={d.url} aria-label={`Download ${r.tag} for ${d.label}`}>
                      <Icon n={d.platform} size={22} />
                      <span className="tx"><b>{d.label}</b><span>{d.name}</span></span>
                      <span className="sz">{bytes(d.size)}</span>
                      <span className="go"><Icon n="download" size={18} /></span>
                    </a>
                  ))}

                  {r.other.length > 0 && (
                    <details className="more">
                      <summary>{r.other.length} other file{r.other.length > 1 ? "s" : ""}</summary>
                      {r.other.map((o) => (
                        <a key={o.name} className="dl-row" href={o.url}>
                          <span className="tx"><span style={{ color: "var(--text)" }}>{o.name}</span></span>
                          <span className="sz">{bytes(o.size)}</span>
                        </a>
                      ))}
                    </details>
                  )}
                </section>
              ))}
            </div>

            <div className="modal-f">
              <a href={`${repoUrl}/releases`} target="_blank" rel="noreferrer">View all on GitHub <Icon n="external" size={16} /></a>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
