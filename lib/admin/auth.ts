import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "gf_admin";
const TTL_MS = 12 * 3600 * 1000;

export const adminEnabled = () => !!process.env.ADMIN_PASSWORD;

const secret = () =>
  process.env.ADMIN_SESSION_SECRET || createHash("sha256").update("getfoss-session:" + (process.env.ADMIN_PASSWORD ?? "")).digest("hex");

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

export function createToken(): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + TTL_MS })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifyToken(token?: string | null): boolean {
  if (!token || !adminEnabled()) return false;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return false;
  const good = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (good.length !== got.length || !timingSafeEqual(good, got)) return false;
  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString()).exp > Date.now();
  } catch {
    return false;
  }
}

export function passwordOk(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? "";
  if (!expected) return false;
  const h = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(h(input), h(expected));
}

/** Call at the top of every admin page and server action. */
export async function requireAdmin(): Promise<void> {
  const jar = await cookies();
  if (!verifyToken(jar.get(COOKIE)?.value)) redirect("/admin/login");
}

// brute-force guard: 6 failed attempts per IP per 15 minutes (per server instance)
const fails = new Map<string, { n: number; until: number }>();
export function loginBlocked(ip: string): boolean {
  const f = fails.get(ip);
  return !!f && f.n >= 6 && f.until > Date.now();
}
export function recordFail(ip: string) {
  const f = fails.get(ip);
  if (!f || f.until < Date.now()) fails.set(ip, { n: 1, until: Date.now() + 15 * 60_000 });
  else f.n++;
}
export const clearFails = (ip: string) => fails.delete(ip);
