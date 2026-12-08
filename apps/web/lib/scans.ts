/** Stored malware scan results. The scanner (scripts/scan.ts, run by GitHub Actions) writes them through /api/scan. */
import { store } from "./admin/store";

export interface ScannedFile {
  name: string;
  url: string;
  /** "" when the file was skipped before it could be hashed */
  sha256: string;
  tag: string;
  result: "clean" | "flagged" | "skipped";
  threat?: string;
  note?: string;
  attested?: boolean;
  at: string;
}
export interface ScanRecord { repo: string; files: ScannedFile[] }

/** Apps with a flagged file. Entries stay until an admin reviews them, whatever later scans say. */
export interface Flagged { repo: string; files: { name: string; tag: string; sha256: string; threat: string; at: string }[] }
export type FlaggedMap = Record<string, Flagged>;

/** repo → [release key, unix seconds] of the last full scan. Kept small: it is rewritten after every app. */
export type DoneMap = Record<string, [string, number]>;

const QUEUE_MAX = 300;
const lc = (x: string) => x.toLowerCase();

export const scannerConfigured = () => (process.env.ADMIN_SCAN_SECRET?.length ?? 0) >= 32;

export const getFlagged = async (): Promise<FlaggedMap> => (await store.get<FlaggedMap>("scan-flagged")) ?? {};
export const getQueue = async (): Promise<string[]> => (await store.get<string[]>("scan-queue")) ?? [];
export const getDone = async (): Promise<DoneMap> => (await store.get<DoneMap>("scan-done")) ?? {};

const records = new Map<string, { at: number; v: ScanRecord | null }>();

export async function getRecord(repo: string): Promise<ScanRecord | null> {
  const key = lc(repo);
  const hit = records.get(key);
  if (hit && Date.now() - hit.at < 60_000) return hit.v;
  const v = await store.get<ScanRecord>(`scan:${key}`);
  if (records.size > 1000) records.clear();
  records.set(key, { at: Date.now(), v });
  return v;
}

const asked = new Map<string, number>();

/** Adds an app to the scan queue. true = it is waiting in the queue. */
export async function enqueue(repo: string): Promise<{ queued: boolean; added: boolean }> {
  const key = lc(repo);
  if (Date.now() - (asked.get(key) ?? 0) < 600_000) return { queued: true, added: false };
  const queue = await getQueue();
  const there = queue.some((r) => lc(r) === key);
  if (!there && queue.length >= QUEUE_MAX) return { queued: false, added: false };
  if (!there) await store.set("scan-queue", [...queue, repo]);
  if (asked.size > 1000) asked.clear();
  asked.set(key, Date.now());
  return { queued: true, added: !there };
}

export async function saveScan(repo: string, releaseKey: string, files: ScannedFile[]) {
  const key = lc(repo);
  const old = (await store.get<ScanRecord>(`scan:${key}`))?.files ?? [];
  const id = (f: ScannedFile) => f.sha256 || f.url;
  const fresh = new Set(files.map(id));
  await store.set(`scan:${key}`, { repo, files: [...files, ...old.filter((f) => !fresh.has(id(f)))].slice(0, 60) } satisfies ScanRecord);
  records.delete(key);

  const bad = files.filter((f) => f.result === "flagged");
  if (bad.length) {
    const flagged = await getFlagged();
    const prev = flagged[key]?.files ?? [];
    const hashes = new Set(bad.map((f) => f.sha256));
    flagged[key] = { repo, files: [...bad.map((f) => ({ name: f.name, tag: f.tag, sha256: f.sha256, threat: f.threat ?? "Unknown", at: f.at })), ...prev.filter((f) => !hashes.has(f.sha256))].slice(0, 20) };
    await store.set("scan-flagged", flagged);
  }

  const done = await getDone();
  done[key] = [releaseKey, Math.floor(Date.now() / 1000)];
  await store.set("scan-done", Object.fromEntries(Object.entries(done).slice(-5000)));

  const queue = await getQueue();
  if (queue.some((r) => lc(r) === key)) await store.set("scan-queue", queue.filter((r) => lc(r) !== key));
  asked.delete(key);
}
