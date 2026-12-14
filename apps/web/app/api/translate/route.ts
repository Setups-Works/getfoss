import { findLocale } from "@/lib/i18n";
import { allow, tooMany } from "@/lib/ratelimit";

const MAX_TEXTS = 60;
const MAX_LENGTH = 1500;
const CACHE_SIZE = 20_000;
/** per server instance; the browser keeps its own copy too */
const cache = new Map<string, string>();

/**
 * English → another language through Google Translate's free endpoint (no key). It is not an official
 * API: Google may limit or change it, and the page then simply stays in English.
 */
export async function POST(req: Request) {
  if (!allow(req, "translate", 120)) return tooMany();
  const body = (await req.json().catch(() => null)) as { lang?: string; texts?: unknown } | null;
  const locale = findLocale(body?.lang);
  const texts = body?.texts;
  if (!locale || locale.code === "en" || !Array.isArray(texts) || texts.length > MAX_TEXTS || !texts.every((t) => typeof t === "string" && t.length <= MAX_LENGTH))
    return Response.json({ ok: false }, { status: 400 });

  const to = locale.g ?? locale.code;
  const key = (t: string) => `${to}\n${t}`;
  const missing = [...new Set(texts as string[])].filter((t) => !cache.has(key(t)));
  if (missing.length) {
    try {
      const res = await fetch(`https://translate.googleapis.com/translate_a/t?client=gtx&sl=en&tl=${to}`, {
        method: "POST",
        body: new URLSearchParams(missing.map((t) => ["q", t])),
        signal: AbortSignal.timeout(10_000),
      });
      const out = (await res.json()) as unknown;
      if (!res.ok || !Array.isArray(out) || out.length !== missing.length) throw new Error(`translate ${res.status}`);
      missing.forEach((t, i) => cache.set(key(t), String(out[i])));
    } catch {
      return Response.json({ ok: false }, { status: 502 });
    }
  }
  const translations = (texts as string[]).map((t) => cache.get(key(t)) ?? t);
  while (cache.size > CACHE_SIZE) cache.delete(cache.keys().next().value!);
  return Response.json({ ok: true, translations });
}
