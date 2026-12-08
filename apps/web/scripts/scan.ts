/**
 * Malware scan of release files with ClamAV, run by .github/workflows/scan.yml.
 *   npm run scan -- --plan   (how many apps need scanning)
 *   npm run scan             (scan them; needs clamd running)
 * Needs SCAN_SECRET (the site's ADMIN_SCAN_SECRET), SITE_URL and GITHUB_TOKEN.
 */
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, createWriteStream, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { githubToken } from "../lib/auth";
import { pickAsset, type Asset, type Release } from "../lib/github";
import { reposBatch } from "../lib/graphql";
import { PLATFORM_ORDER } from "../lib/platforms";
import type { DoneMap, ScannedFile } from "../lib/scans";

const SITE = (process.env.SITE_URL || "https://getfoss.space").replace(/\/$/, "");
const SECRET = process.env.SCAN_SECRET ?? "";
const MINUTES = Number(process.env.SCAN_MINUTES) || 45;
const MAX_BYTES = 1_900_000_000; // clamd cannot read files of 2 GB or more
const RESCAN_AFTER = 30 * 86_400_000; // new signatures catch what older ones missed

interface Target { repo: string; key: string; release: Release; files: Asset[] }

async function api<T>(init?: RequestInit): Promise<T> {
  const res = await fetch(`${SITE}/api/scan`, { ...init, headers: { Authorization: `Bearer ${SECRET}`, "Content-Type": "application/json" } });
  if (!res.ok) throw new Error(`${SITE}/api/scan answered ${res.status}`);
  return (await res.json()) as T;
}

const report = (repo: string, key: string, files: Omit<ScannedFile, "at">[]) => api({ method: "POST", body: JSON.stringify({ repo, key, files }) });

/** The main download of each platform: the files the app pages put behind their buttons. */
function mainFiles(release: Release): Asset[] {
  const out = new Map<string, Asset>();
  for (const id of PLATFORM_ORDER) {
    if (id === "web") continue;
    const a = pickAsset(release.assets, id);
    if (a) out.set(a.url, a);
  }
  return [...out.values()];
}

const releaseKey = (tag: string, files: Asset[]) => createHash("sha256").update([tag, ...files.map((f) => f.sha256 ?? `${f.url}:${f.size}`)].join("\n")).digest("hex").slice(0, 16);

/** Requested apps first, then apps never scanned, then new releases and old results. */
async function plan(): Promise<Target[]> {
  const { queue, done, extra } = await api<{ queue: string[]; done: DoneMap; extra: string[] }>();
  const catalog = JSON.parse(readFileSync("data/catalog.json", "utf8")) as { apps: { fullName: string; downloads?: Record<string, { file: boolean }> }[] };
  const listed = catalog.apps.filter((a) => Object.values(a.downloads ?? {}).some((d) => d.file)).map((a) => a.fullName);
  const names = new Map<string, string>();
  for (const n of [...queue, ...listed, ...extra]) if (!names.has(n.toLowerCase())) names.set(n.toLowerCase(), n);
  const waiting = new Set(queue.map((r) => r.toLowerCase()));

  const batch = await reposBatch([...names.values()]);
  const targets: (Target & { rank: number })[] = [];
  for (const [lc, repo] of names) {
    const release = batch.get(lc)?.release;
    const files = release ? mainFiles(release) : [];
    const key = release ? releaseKey(release.tag, files) : "";
    const last = done[lc];
    const current = !!last && last[0] === key && Date.now() - last[1] * 1000 < RESCAN_AFTER;
    if (!release || !files.length || current) {
      // nothing to do: take it off the queue (but leave it if GitHub did not answer for it)
      if (waiting.has(lc) && batch.has(lc) && !process.argv.includes("--plan")) await report(repo, key, []);
      continue;
    }
    targets.push({ repo, key, release, files, rank: waiting.has(lc) ? 0 : last ? 2 : 1 });
  }
  return targets.sort((a, b) => a.rank - b.rank);
}

/** "path: Win.Trojan.X FOUND" → the threat name; null = clean. Rejects when the scanner itself failed. */
function clamscan(path: string): Promise<string | null> {
  return new Promise((resolve, reject) => {
    execFile("clamdscan", ["--fdpass", "--no-summary", path], { maxBuffer: 1 << 20, timeout: 900_000 }, (error, stdout, stderr) => {
      const found = stdout.match(/: (.+) FOUND\s*$/m)?.[1];
      if (found) resolve(found);
      else if (!error && /: OK\s*$/m.test(stdout)) resolve(null);
      else reject(new Error(`clamdscan failed: ${(stderr || stdout || error?.message || "").trim().slice(0, 300)}`));
    });
  });
}

/** A scanner that finds nothing at all would report everything clean, so prove it detects the standard test file first. */
async function selfTest(dir: string) {
  const path = join(dir, "selftest");
  writeFileSync(path, ["X5O!P%@AP[4\\PZX54(P^)7CC)7}$", "EICAR-STANDARD-ANTIVIRUS-TEST-FILE", "!$H+H*"].join(""));
  if (!(await clamscan(path))) throw new Error("ClamAV did not detect the EICAR test file; refusing to report results.");
  rmSync(path);
}

async function download(url: string, path: string): Promise<string> {
  const res = await fetch(url, { signal: AbortSignal.timeout(900_000) });
  if (!res.ok || !res.body) throw new Error(`download answered ${res.status}`);
  const hash = createHash("sha256");
  let size = 0;
  const tap = new Transform({
    transform(chunk: Buffer, _enc, done) {
      size += chunk.length;
      if (size > MAX_BYTES) return done(new Error("file is larger than announced"));
      hash.update(chunk);
      done(null, chunk);
    },
  });
  await pipeline(Readable.fromWeb(res.body as Parameters<typeof Readable.fromWeb>[0]), tap, createWriteStream(path));
  return hash.digest("hex");
}

/** Whether GitHub holds a build attestation for this exact file. */
async function attested(repo: string, sha256: string): Promise<boolean> {
  try {
    const token = await githubToken();
    const res = await fetch(`https://api.github.com/repos/${repo}/attestations/sha256:${sha256}`, {
      headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    });
    return res.ok && ((await res.json()) as { attestations?: unknown[] }).attestations!.length > 0;
  } catch {
    return false;
  }
}

async function scanFile(repo: string, tag: string, asset: Asset, dir: string): Promise<Omit<ScannedFile, "at">> {
  const base = { name: asset.name, url: asset.url, tag };
  if (asset.size > MAX_BYTES) return { ...base, sha256: asset.sha256 ?? "", result: "skipped", note: "Too large for the scanner (about 2 GB or more)" };
  const path = join(dir, "file"); // never the publisher's file name
  try {
    const sha256 = await download(asset.url, path);
    // not the file GitHub described: it was replaced meanwhile or arrived broken, so try again later
    if (asset.sha256 && sha256 !== asset.sha256) throw new Error("fingerprint does not match GitHub's");
    const threat = await clamscan(path);
    if (threat?.startsWith("Heuristics.Limits.Exceeded")) return { ...base, sha256, result: "skipped", note: "Too large or deeply packed to read completely" };
    const proof = (await attested(repo, sha256)) ? { attested: true } : {};
    return { ...base, sha256, ...proof, ...(threat ? { result: "flagged" as const, threat } : { result: "clean" as const }) };
  } finally {
    rmSync(path, { force: true });
  }
}

async function main() {
  const onlyPlan = process.argv.includes("--plan");
  const output = (n: number) => process.env.GITHUB_OUTPUT && appendFileSync(process.env.GITHUB_OUTPUT, `count=${n}\n`);
  if (!SECRET) {
    console.log("SCAN_SECRET is not set: nothing to do.");
    return output(0);
  }
  const targets = await plan();
  console.log(`${targets.length} apps to scan`);
  if (onlyPlan) return output(targets.length);

  const dir = mkdtempSync(join(tmpdir(), "getfoss-scan-"));
  const stop = Date.now() + MINUTES * 60_000;
  let scanned = 0;
  let failed = 0;
  try {
    await selfTest(dir);
    for (const t of targets) {
      if (Date.now() > stop) break; // the next run carries on
      const results: Omit<ScannedFile, "at">[] = [];
      let complete = true;
      for (const asset of t.files) {
        try {
          const r = await scanFile(t.repo, t.release.tag, asset, dir);
          console.log(`${r.result.padEnd(8)} ${t.repo} ${asset.name}${r.threat ? ` (${r.threat})` : ""}`);
          if (r.result === "flagged") console.log(`::warning::${t.repo} ${asset.name} flagged: ${r.threat}`);
          results.push(r);
        } catch (e) {
          complete = false;
          failed++;
          console.warn(`error    ${t.repo} ${asset.name}: ${(e as Error).message}`);
        }
      }
      await report(t.repo, complete ? t.key : "", results);
      scanned++;
    }
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  console.log(`✓ ${scanned}/${targets.length} apps, ${failed} file errors`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
