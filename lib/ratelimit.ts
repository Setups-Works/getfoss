/**
 * Small in-memory sliding-window limiter (per server instance). Good enough to blunt scripts and
 * accidental floods; put CloudFront/WAF rate rules in front for real DDoS protection.
 */
const buckets = new Map<string, number[]>();

export const clientIp = (req: Request) => (req.headers.get("x-forwarded-for") ?? "local").split(",")[0].trim().slice(0, 64) || "local";

/** true = allowed. `name` separates endpoints; `max` requests per `windowMs`. */
export function allow(req: Request, name: string, max: number, windowMs = 60_000): boolean {
  const now = Date.now();
  const key = `${name}|${clientIp(req)}`;
  const recent = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= max) { buckets.set(key, recent); return false; }
  recent.push(now);
  buckets.set(key, recent);
  if (buckets.size > 5000) for (const [k, v] of buckets) if (!v.some((t) => now - t < windowMs)) buckets.delete(k); // keep memory bounded
  return true;
}

export const tooMany = () =>
  new Response(JSON.stringify({ ok: false, error: "Too many requests. Slow down and try again shortly." }), {
    status: 429,
    headers: { "content-type": "application/json", "retry-after": "60" },
  });
