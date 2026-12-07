import { NextResponse } from "next/server";
import { recordApp } from "@/lib/admin/stats";
import { getSettings } from "@/lib/admin/settings";
import { parseDownload } from "@/lib/downloads";
import { allow } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/**
 * Counts from the GetFoss app: a new install, the first opening of a day, a download.
 * Nothing identifies a person or a phone. Always answers 204, so the app never has to care.
 */
export async function POST(req: Request) {
  const quiet = new NextResponse(null, { status: 204 });
  try {
    if (!allow(req, "ping", 30) || !(await getSettings()).track) return quiet;
    const raw = await req.text();
    if (raw.length > 1000) return quiet;
    const b = JSON.parse(raw);
    const os = b.os === "android" ? "Android" : b.os === "ios" ? "iOS" : "";
    if (!os) return quiet;
    const version = typeof b.v === "string" && /^\d{1,3}(\.\d{1,3}){0,2}$/.test(b.v) ? b.v : "";
    const h = req.headers;
    const country = (h.get("cloudfront-viewer-country") || h.get("cf-ipcountry") || h.get("x-vercel-ip-country") || "").slice(0, 2).toUpperCase();
    const base = { os, version, country };
    if (b.t === "install" || b.t === "open") await recordApp({ ...base, type: b.t });
    else if (b.t === "dl" && typeof b.url === "string" && b.url.startsWith("https://github.com/") && b.url.includes("/releases/download/")) {
      const d = parseDownload(b.url.slice(0, 500));
      if (d) await recordApp({ ...base, type: "dl", repo: d.repo });
    }
  } catch { /* malformed */ }
  return quiet;
}
