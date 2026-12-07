"use client";
import { useState } from "react";
import { Icon } from "./Icon";
import { AppIcon } from "./AppIcon";

interface Result {
  ok: boolean;
  error?: string;
  app?: { fullName: string; description: string; stars: number; license: string; icon: string | null; platform: string | null };
  version?: string | null;
  platforms?: { id: string; label: string; file: string; size: number }[];
  issues?: string[];
  checks?: { label: string; ok: boolean; detail: string }[];
  listed?: boolean;
  eligible?: boolean;
}

export function SubmitChecker() {
  const [repo, setRepo] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [req, setReq] = useState<{ ok: boolean; text: string } | null>(null);
  const [sending, setSending] = useState(false);

  async function check(e: React.FormEvent) {
    e.preventDefault();
    if (!repo.trim()) return;
    setBusy(true);
    setRes(null);
    setReq(null);
    try {
      const r = await fetch(`/api/check?repo=${encodeURIComponent(repo.trim())}`);
      setRes(await r.json());
    } catch {
      setRes({ ok: false, error: "Couldn’t reach the server. Try again." });
    }
    setBusy(false);
  }

  async function request() {
    if (!res?.app) return;
    setSending(true);
    try {
      const r = await fetch("/api/submit", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ repo: res.app.fullName }) });
      const j = await r.json();
      setReq({ ok: !!j.ok, text: j.message ?? j.error ?? "Something went wrong." });
    } catch {
      setReq({ ok: false, text: "Couldn’t reach the server. Try again." });
    }
    setSending(false);
  }

  return (
    <div className="card pad">
      <form className="check-form" onSubmit={check}>
        <input
          value={repo}
          onChange={(e) => setRepo(e.target.value)}
          placeholder="owner/repository, e.g. obsidianmd/obsidian-releases"
          aria-label="GitHub repository"
          autoComplete="off"
          spellCheck={false}
        />
        <button type="submit" disabled={busy}>{busy ? "Checking…" : "Check repo"}</button>
      </form>

      {res && !res.ok && <p className="check-msg bad">{res.error}</p>}

      {res?.ok && res.app && (
        <div className="check-res">
          <div className="check-head">
            <AppIcon icon={res.app.icon ?? undefined} name={res.app.fullName} platform={res.app.platform ?? undefined} className="chk-ic" />
            <div>
              <b>{res.app.fullName}</b>
              <span>★ {res.app.stars.toLocaleString()} · {res.app.license || "no license"}{res.version ? ` · ${res.version}` : ""}</span>
            </div>
          </div>

          {res.listed && <p className="check-msg ok"><Icon n="shield" size={18} /> Already listed on GetFoss.</p>}
          {!res.listed && res.eligible && (
            <p className="check-msg ok"><Icon n="shield" size={18} /> Eligible. It will appear automatically after the next daily refresh.</p>
          )}

          {!!res.platforms?.length && (
            <ul className="check-list">
              {res.platforms.map((p) => (
                <li key={p.id}><Icon n={p.id} size={18} /><b>{p.label}</b><span>{p.file}</span></li>
              ))}
            </ul>
          )}

          {!res.listed && (
            <div style={{ marginTop: 16 }}>
              <button type="button" className="btn-dl" onClick={request} disabled={sending || req?.ok === true} style={{ width: "auto", padding: "0 28px" }}>
                {sending ? "Sending…" : "Request listing"}
              </button>
              {req && <p className={"check-msg " + (req.ok ? "ok" : "bad")}>{req.text}</p>}
              <p style={{ fontSize: 13, marginTop: 8 }}>Doesn’t meet the automatic rules? Send it anyway: a person reviews every request.</p>
            </div>
          )}

          {!!res.checks?.length && (
            <ul className="check-badges">
              {res.checks.map((c) => (
                <li key={c.label} className={c.ok ? "pass" : "fail"}>
                  <span className="badge">{c.ok ? "✓ Pass" : "✗ Fix"}</span>
                  <b>{c.label}</b>
                  <span className="det">{c.detail}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
