import { allow, tooMany } from "@/lib/ratelimit";
import { after, NextResponse } from "next/server";
import { flush, record } from "@/lib/admin/stats";
import { getSettings } from "@/lib/admin/settings";
import { parseDownload } from "@/lib/downloads";

export const dynamic = "force-dynamic";

const SPONSOR_OPTIONS = ["Razorpay button", "Buy Me a Coffee", "Amount form", "Stripe card"];
const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|monitor|uptime|curl|wget|python|axios|go-http/i;
const clip = (s: unknown, n: number) => (typeof s === "string" ? s.slice(0, n) : "");

/** Beacon endpoint for the built-in analytics. Always answers 204: never breaks the page. */
export async function POST(req: Request) {
  const quiet = new NextResponse(null, { status: 204 });
  try {
    if (!allow(req, "track", 120)) return quiet;
    const h = req.headers;
    const ua = h.get("user-agent") ?? "";
    if (BOT.test(ua) || h.get("dnt") === "1" || (h.get("cookie") ?? "").includes("gf_admin=")) return quiet; // bots, Do-Not-Track, and the admins themselves
    if (!(await getSettings()).track) return quiet;
    after(() => flush()); // a Worker may stop before a timer fires
    const raw = await req.text();
    if (raw.length > 2000) return quiet;
    const b = JSON.parse(raw);
    const path = clip(b.p, 200).split("?")[0];
    if (!path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) return quiet;
    const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
    const country = (h.get("cloudfront-viewer-country") || h.get("cf-ipcountry") || h.get("x-vercel-ip-country") || "").slice(0, 2).toUpperCase();
    if (b.t === "dl") {
      const d = parseDownload(clip(b.to, 500), path);
      if (d) record({ type: "dl", path, ip, ua, country, repo: d.repo, file: d.file, platform: d.platform });
      return quiet;
    }
    if (b.t === "sp") {
      const to = clip(b.to, 40);
      if (SPONSOR_OPTIONS.includes(to)) record({ type: "sp", path, to, ip, ua, country });
      return quiet;
    }
    if (b.t === "out") {
      let to = "";
      try { const u = new URL(clip(b.to, 500)); if (/^https?:$/.test(u.protocol)) to = u.host + u.pathname.split("/").slice(0, 4).join("/"); } catch { /* ignore */ }
      if (to) record({ type: "out", path, to, ip, ua, country });
      return quiet;
    }
    let ref = "";
    try { const u = new URL(clip(b.r, 500)); if (u.host && u.host !== new URL(req.url).host) ref = u.host.replace(/^www\./, ""); } catch { /* direct */ }
    const u = b.u && typeof b.u === "object" ? [clip(b.u.s, 40), clip(b.u.m, 40), clip(b.u.c, 60)] : [];
    record({ type: "pv", path, ref, utm: u[0] || u[2] ? u.map((x) => x || "-").join(" / ") : "", q: path === "/search" ? clip(b.q, 60) : "", ip, ua, country });
  } catch { /* malformed beacon */ }
  return quiet;
}
