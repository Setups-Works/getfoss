/** Puts together what an app page says about security: scan results, the project's advisories and its Scorecard. */
import type { Advisory, Security, SecurityFile } from "@getfoss/shared/security";
import { runtime } from "./admin/runtime";
import { dispatchWorkflow } from "./admin/dispatch";
import { isBlocked, isHeld } from "./catalog";
import { cacheGet, cacheSet } from "./diskcache";
import { getAdvisories } from "./ecosystems";
import type { RepoAdvisory } from "./github";
import { enqueue, getRecord, scannerConfigured } from "./scans";

export interface ListedFile { name: string; url: string; sha256?: string }

const numbers = (v: string) => v.split(".").map(Number);
function compare(a: string, b: string): number {
  const x = numbers(a), y = numbers(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const d = (x[i] ?? 0) - (y[i] ?? 0);
    if (d) return d;
  }
  return 0;
}

export function advisoryStatus(patched: string, tag: string | undefined): Advisory["status"] {
  const version = tag?.match(/\d+(\.\d+)+/)?.[0];
  const fixes: string[] = Array.from(patched.match(/\d+(\.\d+)+/g) ?? [], String).sort(compare);
  if (!version || !fixes.length) return "unknown";
  if (compare(version, fixes[fixes.length - 1]) >= 0) return "fixed";
  return compare(version, fixes[0]) < 0 ? "affected" : "unknown"; // several release lines: cannot tell
}

function advisories(list: RepoAdvisory[], tag: string | undefined): Advisory[] {
  const order = { affected: 0, unknown: 1, fixed: 2 };
  return list
    .map((a): Advisory => {
      const patched = (a.vulnerabilities ?? []).map((v) => v.patched_versions).filter(Boolean).join(", ");
      return { id: a.ghsa_id, summary: a.summary, severity: a.severity ?? "unknown", url: a.html_url, ...(patched ? { patched } : {}), status: advisoryStatus(patched, tag) };
    })
    .sort((a, b) => order[a.status] - order[b.status]);
}

async function scorecard(repo: string): Promise<Security["scorecard"]> {
  const key = `scorecard:${repo.toLowerCase()}`;
  const hit = cacheGet(key);
  if (hit && Date.now() - hit.at < 86_400_000) return JSON.parse(hit.body);
  try {
    const res = await fetch(`https://api.securityscorecards.dev/projects/github.com/${repo}`, { cache: "no-store", signal: AbortSignal.timeout(3000) });
    if (!res.ok && res.status !== 404) return hit ? JSON.parse(hit.body) : null;
    const j = res.ok ? ((await res.json()) as { score?: number; date?: string }) : null;
    const value = j && typeof j.score === "number" && j.score >= 0 ? { score: j.score, date: (j.date ?? "").slice(0, 10), url: `https://scorecard.dev/viewer/?uri=github.com/${repo}` } : null;
    cacheSet(key, { at: Date.now(), body: JSON.stringify(value) });
    return value;
  } catch {
    return hit ? JSON.parse(hit.body) : null;
  }
}

/** `files` are the main downloads shown for the app. Call ensureRuntime() first. Never throws. */
export async function securityOf(repo: string, files: ListedFile[], tag: string | undefined): Promise<Security> {
  const [owner, name] = repo.split("/");
  const [record, published, score] = await Promise.all([
    getRecord(repo).catch(() => null),
    getAdvisories(owner, name).catch(() => null),
    scorecard(repo),
  ]);
  const allowed = new Set(runtime().o.allowedFiles);
  const held = isHeld(repo);
  let scannedAt: string | undefined;

  // one file can serve two platforms
  const shown: SecurityFile[] = [...new Map(files.map((f) => [f.url, f])).values()].map((f) => {
    // matched by fingerprint, so a replaced file counts as unscanned; the address is only for old uploads without one
    const s = record?.files.find((x) => (f.sha256 ? x.sha256 === f.sha256 : x.url === f.url));
    if (!s) return { name: f.name, result: "unscanned", ...(f.sha256 ? { sha256: f.sha256 } : {}) };
    if (!scannedAt || s.at > scannedAt) scannedAt = s.at;
    return {
      name: f.name,
      result: s.result === "flagged" && allowed.has(s.sha256) ? "cleared" : s.result,
      ...(s.sha256 ? { sha256: s.sha256 } : {}),
      ...(s.threat ? { threat: s.threat } : {}),
      ...(s.note ? { note: s.note } : {}),
      ...(s.attested ? { attested: true } : {}),
    };
  });

  if (held) {
    // name the flagged files, even ones from an older release
    for (const bad of runtime().flagged[repo.toLowerCase()]?.files ?? []) {
      if (allowed.has(bad.sha256)) continue;
      const i = shown.findIndex((f) => f.sha256 === bad.sha256);
      const entry: SecurityFile = { name: bad.name, result: "flagged", threat: bad.threat, sha256: bad.sha256 };
      if (i < 0) shown.push(entry); else shown[i] = entry;
      if (!scannedAt || bad.at > scannedAt) scannedAt = bad.at;
    }
  }

  const checked = shown.filter((f) => f.result === "clean" || f.result === "cleared").length;
  const state: Security["state"] = held ? "held" : !shown.length ? "none" : checked === shown.length ? "scanned" : checked ? "partial" : "unscanned";

  let queued = false;
  if (!held && scannerConfigured() && !isBlocked(repo) && shown.some((f) => f.result === "unscanned")) {
    try {
      const q = await enqueue(repo);
      queued = q.queued;
      if (q.added) await dispatchWorkflow("scan.yml", { onceEvery: 600_000 });
    } catch (e) {
      console.error("scan queue failed", e instanceof Error ? e.message : e);
    }
  }

  return { state, queued, files: shown, ...(scannedAt ? { scannedAt } : {}), advisories: published ? advisories(published, tag) : null, scorecard: score };
}
