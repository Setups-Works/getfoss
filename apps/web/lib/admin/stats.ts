import { createHash } from "node:crypto";
import { store } from "./store";

/**
 * First-party, cookie-less analytics. One small document per day; no IPs are stored
 * (a visitor is a daily-rotating hash). Writes are buffered and flushed every few seconds.
 */
type Rec = Record<string, number>;
export interface Day {
  v: number; u: string[]; pages: Rec; apps: Rec; refs: Rec; utm: Rec; dev: Rec; geo: Rec; out: Rec; q: Rec;
  /** downloads: total, per app (owner/repo), per platform, per file ("owner/repo · file"), per country */
  d: number; dl: Rec; dlp: Rec; dlf: Rec; dlg: Rec;
  /** sponsor button clicks, per option */
  sp: Rec;
  /** the GetFoss app: new installs, phones that opened it, downloads made inside it; then by app, version, system and country */
  ai: number; ao: number; ad: number; adl: Rec; av: Rec; aos: Rec; ag: Rec;
}
const empty = (): Day => ({ v: 0, u: [], pages: {}, apps: {}, refs: {}, utm: {}, dev: {}, geo: {}, out: {}, q: {}, d: 0, dl: {}, dlp: {}, dlf: {}, dlg: {}, sp: {}, ai: 0, ao: 0, ad: 0, adl: {}, av: {}, aos: {}, ag: {} });

const MAX_KEYS = 400, MAX_VISITORS = 5000;
const bump = (r: Rec, k: string, n = 1) => { if (k) r[k] = (r[k] ?? 0) + n; };
function prune(r: Rec) {
  const keys = Object.keys(r);
  if (keys.length <= MAX_KEYS) return;
  keys.sort((a, b) => r[b] - r[a]).slice(MAX_KEYS).forEach((k) => delete r[k]);
}
const FIELDS = ["pages", "apps", "refs", "utm", "dev", "geo", "out", "q", "dl", "dlp", "dlf", "dlg", "sp", "adl", "av", "aos", "ag"] as const;

function merge(a: Day, b: Day): Day {
  const o = empty();
  o.v = a.v + b.v;
  o.d = (a.d ?? 0) + (b.d ?? 0);
  for (const f of ["ai", "ao", "ad"] as const) o[f] = (a[f] ?? 0) + (b[f] ?? 0);
  o.u = [...new Set([...a.u, ...b.u])].slice(0, MAX_VISITORS);
  for (const f of FIELDS) {
    for (const k of Object.keys(a[f] ?? {})) bump(o[f], k, a[f][k]);
    for (const k of Object.keys(b[f] ?? {})) bump(o[f], k, b[f][k]);
    prune(o[f]);
  }
  return o;
}

const INSTALLS = "app:installs"; // all-time, since the daily documents only cover a range
export const totalInstalls = async () => (await store.get<number>(INSTALLS).catch(() => null)) ?? 0;

export const dayKey = (d = new Date()) => d.toISOString().slice(0, 10);
const buffer = new Map<string, Day>();
let timer: ReturnType<typeof setTimeout> | null = null;
let flushing: Promise<void> = Promise.resolve();

export function flush(): Promise<void> {
  if (timer) { clearTimeout(timer); timer = null; }
  const batch = [...buffer.entries()];
  buffer.clear();
  flushing = flushing.then(async () => {
    for (const [day, d] of batch) {
      try {
        const cur = (await store.get<Day>(`stats:${day}`)) ?? empty();
        await store.set(`stats:${day}`, merge({ ...empty(), ...cur }, d));
        if (d.ai) await store.set(INSTALLS, ((await store.get<number>(INSTALLS)) ?? 0) + d.ai);
      } catch (e) {
        console.error("stats flush failed", e instanceof Error ? e.message : e);
      }
    }
  });
  return flushing;
}

export interface Hit {
  type: "pv" | "out" | "dl" | "sp";
  path: string; ref?: string; utm?: string; to?: string; q?: string;
  repo?: string; file?: string; platform?: string;
  ip: string; ua: string; country?: string;
}

const salt = () => process.env.ADMIN_SESSION_SECRET || "getfoss";
const device = (ua: string) => (/ipad|tablet/i.test(ua) ? "Tablet" : /mobi|android|iphone/i.test(ua) ? "Mobile" : "Desktop");
const browser = (ua: string) =>
  /edg\//i.test(ua) ? "Edge" : /opr\/|opera/i.test(ua) ? "Opera" : /firefox|fxios/i.test(ua) ? "Firefox" : /chrome|crios/i.test(ua) ? "Chrome" : /safari/i.test(ua) ? "Safari" : "Other";

export function record(h: Hit) {
  const day = dayKey();
  const d = buffer.get(day) ?? empty();
  buffer.set(day, d);
  if (h.type === "pv") {
    d.v++;
    d.u.push(createHash("sha256").update(`${salt()}|${day}|${h.ip}|${h.ua}`).digest("hex").slice(0, 10));
    bump(d.pages, h.path);
    const m = h.path.match(/^\/app\/([^/]+)\/([^/]+)/);
    if (m) bump(d.apps, `${m[1]}/${m[2]}`);
    bump(d.refs, h.ref || "(direct)");
    if (h.utm) bump(d.utm, h.utm);
    bump(d.dev, `${device(h.ua)} · ${browser(h.ua)}`);
    bump(d.geo, h.country || "Unknown");
    if (h.q) bump(d.q, h.q.toLowerCase());
  } else if (h.type === "dl" && h.repo) {
    d.d++;
    bump(d.dl, h.repo);
    bump(d.dlp, h.platform || "other");
    if (h.file) bump(d.dlf, `${h.repo} · ${h.file}`);
    bump(d.dlg, h.country || "Unknown");
  } else if (h.type === "sp") {
    bump(d.sp, h.to ?? "");
  } else if (h.to) {
    bump(d.out, `${h.path} → ${h.to}`);
  }
  timer ??= setTimeout(() => void flush(), 8000);
}

export type AppHit = { os: string; version: string; country: string } & ({ type: "install" | "open" } | { type: "dl"; repo: string });

/** A count sent by the GetFoss app. Written at once: these are rare, and a serverless instance may sleep before a timer fires. */
export function recordApp(h: AppHit) {
  const day = dayKey();
  const d = buffer.get(day) ?? empty();
  buffer.set(day, d);
  if (h.type === "dl") {
    d.ad++;
    bump(d.adl, h.repo);
  } else if (h.type === "install") {
    d.ai++;
    bump(d.ag, h.country || "Unknown");
  } else {
    d.ao++;
    bump(d.av, h.version || "Unknown");
    bump(d.aos, h.os);
  }
  return flush();
}

/** Last `days` days, oldest first, with anything still buffered included. */
export async function loadDays(days: number): Promise<{ day: string; d: Day }[]> {
  await flush();
  const keys = Array.from({ length: days }, (_, i) => dayKey(new Date(Date.now() - (days - 1 - i) * 86_400_000)));
  const found = await store.getMany<Day>(keys.map((day) => `stats:${day}`)).catch((e) => {
    console.error("stats read failed", e instanceof Error ? e.message : e);
    return new Map<string, Day>();
  });
  return keys.map((day) => ({ day, d: { ...empty(), ...found.get(`stats:${day}`) } }));
}

export function sumRec(list: Day[], f: (typeof FIELDS)[number]): [string, number][] {
  const o: Rec = {};
  for (const d of list) for (const k of Object.keys(d[f] ?? {})) bump(o, k, d[f][k]);
  return Object.entries(o).sort((a, b) => b[1] - a[1]);
}
