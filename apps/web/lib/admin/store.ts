import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Tiny JSON key-value store for admin data (overrides, extra apps, submissions, audit log).
 *  - SUPABASE_URL and SUPABASE_SECRET_KEY set -> Supabase table getfoss_kv (see deploy/cloudflare/schema.sql)
 *  - otherwise      -> files in .data/ on local disk (dev, or a VPS)
 */
export interface Store {
  get<T>(key: string): Promise<T | null>;
  set(key: string, value: unknown): Promise<void>;
  /** Several keys in one go: a free Worker may only make 50 requests while answering one. */
  getMany<T>(keys: string[]): Promise<Map<string, T>>;
  kind: "supabase" | "file";
}

// One file per key, so reading the settings doesn't parse months of analytics.
const DIR = join(process.cwd(), ".data");
/** Where everything used to live in one file. Still read for keys that have no file of their own yet. */
const OLD_FILE = join(DIR, "admin.json");
const path = (key: string) => join(DIR, "kv", `${encodeURIComponent(key)}.json`);

/** null if the file isn't there. A damaged file throws, so it is never mistaken for empty and written over. */
function readJson(file: string): unknown {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

const read = <T>(key: string) => (readJson(path(key)) ?? (readJson(OLD_FILE) as Record<string, unknown> | null)?.[key] ?? null) as T | null;

const fileStore: Store = {
  kind: "file",
  async get<T>(key: string) {
    return read<T>(key);
  },
  async getMany<T>(keys: string[]) {
    const found = new Map<string, T>();
    for (const k of keys) {
      const v = read<T>(k);
      if (v != null) found.set(k, v);
    }
    return found;
  },
  async set(key, value) {
    mkdirSync(join(DIR, "kv"), { recursive: true });
    // Written aside and renamed, so a crash or a full disk can't leave half a file behind.
    const tmp = `${path(key)}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(value), { mode: 0o600 });
    renameSync(tmp, path(key));
  },
};

function supabaseStore(url: string, key: string): Store {
  const base = `${url.replace(/\/$/, "")}/rest/v1/getfoss_kv`;
  const headers = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  // No cache option on purpose: "no-store" would turn the static pages that read admin data into dynamic ones.
  const call = async (query: string, init?: RequestInit) => {
    const res = await fetch(base + query, { ...init, headers: { ...headers, ...init?.headers }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return res;
  };
  return {
    kind: "supabase",
    async get<T>(k: string) {
      const rows = (await (await call(`?select=value&pk=eq.${encodeURIComponent(k)}`)).json()) as { value: T }[];
      return rows[0]?.value ?? null;
    },
    async getMany<T>(keys: string[]) {
      const list = encodeURIComponent(keys.map((k) => `"${k}"`).join(","));
      const rows = (await (await call(`?select=pk,value&pk=in.(${list})`)).json()) as { pk: string; value: T }[];
      return new Map(rows.map((r) => [r.pk, r.value]));
    },
    async set(k, value) {
      await call("?on_conflict=pk", {
        method: "POST",
        headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ pk: k, value, updated_at: new Date().toISOString() }),
      });
    },
  };
}

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
export const store: Store = SUPABASE_URL && SUPABASE_SECRET_KEY ? supabaseStore(SUPABASE_URL, SUPABASE_SECRET_KEY) : fileStore;
