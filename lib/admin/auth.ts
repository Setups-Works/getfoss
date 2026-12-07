import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const COOKIE = "gf_admin";
const TTL_MS = 12 * 3600 * 1000;

/** In production the admin also needs a strong, separate session secret (and a password); otherwise it stays switched off. */
export const adminEnabled = () =>
  !!process.env.ADMIN_PASSWORD && (process.env.NODE_ENV !== "production" || (process.env.ADMIN_SESSION_SECRET ?? "").length >= 32);
export const weakPassword = () => (process.env.ADMIN_PASSWORD ?? "").length < 12;

const secret = () =>
  process.env.ADMIN_SESSION_SECRET || createHash("sha256").update("getfoss-session:" + (process.env.ADMIN_PASSWORD ?? "")).digest("hex");

const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

/** Who may sign in (comma-separated ADMIN_USERS: an email or a GitHub-style username each). All share ADMIN_PASSWORD. */
export const ADMINS = (process.env.ADMIN_USERS ?? "nitheeraj1@gmail.com").split(",").map((x) => x.trim()).filter(Boolean);
export const isAdminUser = (id: string) => ADMINS.some((a) => a.toLowerCase() === id.trim().toLowerCase());

export function createToken(user: string): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + TTL_MS, u: user })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

/** The signed-in admin's id, or null when the token is missing, forged, expired or no longer on the list. */
export function tokenUser(token?: string | null): string | null {
  if (!token || !adminEnabled()) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const good = Buffer.from(sign(payload));
  const got = Buffer.from(sig);
  if (good.length !== got.length || !timingSafeEqual(good, got)) return null;
  try {
    const t = JSON.parse(Buffer.from(payload, "base64url").toString());
    return t.exp > Date.now() && typeof t.u === "string" && isAdminUser(t.u) ? t.u : null;
  } catch {
    return null;
  }
}
export const verifyToken = (token?: string | null) => tokenUser(token) !== null;

export async function currentAdmin(): Promise<string | null> {
  return tokenUser((await cookies()).get(COOKIE)?.value);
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
