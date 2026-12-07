import { allow, tooMany } from "@/lib/ratelimit";
import { ensureRuntime } from "@/lib/admin/runtime";
import { NextResponse } from "next/server";
import { discoverPage, pickAsset } from "@/lib/github";
import { reposBatch } from "@/lib/graphql";
import { catalogPlatform, isBlocked } from "@/lib/catalog";
import { isPlatform, type PlatformId } from "@/lib/platforms";

export const dynamic = "force-dynamic";

/** New apps beyond the catalog: GET /api/more?platform=android&page=1 */
export async function GET(req: Request) {
  if (!allow(req, "more", 20)) return tooMany();
  const sp = new URL(req.url).searchParams;
  const id = sp.get("platform") ?? "";
  const page = Math.min(8, Math.max(1, Number(sp.get("page")) || 1));
  if (!isPlatform(id)) return NextResponse.json({ apps: [], end: true });
  await ensureRuntime();
  try {
    const known = new Set(catalogPlatform(id as PlatformId, 5000).map((a) => a.fullName.toLowerCase()));
    const { apps: found, end } = await discoverPage(id as PlatformId, page);
    const fresh = found.filter((a) => !known.has(a.fullName.toLowerCase()) && !isBlocked(a.fullName));
    if (id === "web") {
      return NextResponse.json({ end, apps: fresh.map((a) => ({ ...a, download: { url: a.homepage || a.url, name: "Website", size: 0, file: false } })) });
    }
    const batch = await reposBatch(fresh.map((a) => a.fullName));
    const apps = fresh.flatMap((a) => {
      const hit = batch.get(a.fullName.toLowerCase());
      const asset = hit?.release && pickAsset(hit.release.assets, id as PlatformId);
      return hit && asset ? [{ ...hit.app, version: hit.release!.tag, download: { url: asset.url, name: asset.name, size: asset.size, file: true } }] : [];
    });
    return NextResponse.json({ end, apps });
  } catch {
    return NextResponse.json({ apps: [], end: false, error: true });
  }
}
