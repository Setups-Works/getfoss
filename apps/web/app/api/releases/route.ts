import { allow, tooMany } from "@/lib/ratelimit";
import { NextResponse } from "next/server";
import { pickAsset } from "@/lib/github";
import { loadReleases } from "@/lib/repo";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";
import { ensureRuntime } from "@/lib/admin/runtime";
import { isBlocked, isHeld } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!allow(req, "releases", 30)) return tooMany();
  const repo = new URL(req.url).searchParams.get("repo") ?? "";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return NextResponse.json({ error: "Bad repo" }, { status: 400 });
  const [owner, name] = repo.split("/");
  await ensureRuntime();
  if (isBlocked(repo)) return NextResponse.json({ error: "App not found" }, { status: 404 });
  const held = isHeld(repo);
  try {
    const releases = await loadReleases(owner, name, 20, true);
    return NextResponse.json(
      releases.map((r) => {
        const assets = held ? [] : r.assets; // a flagged project offers no files until it is reviewed
        const main = PLATFORM_ORDER.filter((p) => p !== "web").flatMap((p) => {
          const a = pickAsset(assets, p);
          return a ? [{ platform: p, label: PLATFORMS[p].label, name: a.name, size: a.size, url: a.url, sha256: a.sha256 }] : [];
        });
        const used = new Set(main.map((m) => m.name));
        return {
          tag: r.tag,
          name: r.name,
          date: r.publishedAt,
          prerelease: !!r.prerelease,
          notes: r.body.slice(0, 6000),
          downloads: main,
          other: assets.filter((a) => !used.has(a.name)).slice(0, 20).map((a) => ({ name: a.name, size: a.size, url: a.url, sha256: a.sha256 })),
        };
      }),
    );
  } catch {
    return NextResponse.json({ error: "Couldn’t load releases from GitHub." }, { status: 502 });
  }
}
