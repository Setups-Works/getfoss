import { allow, tooMany } from "@/lib/ratelimit";
import { NextResponse } from "next/server";
import { getReleases, pickAsset } from "@/lib/github";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!allow(req, "releases", 30)) return tooMany();
  const repo = new URL(req.url).searchParams.get("repo") ?? "";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) return NextResponse.json({ error: "Bad repo" }, { status: 400 });
  const [owner, name] = repo.split("/");
  try {
    const releases = await getReleases(owner, name, 20);
    return NextResponse.json(
      releases.map((r) => {
        const main = PLATFORM_ORDER.filter((p) => p !== "web").flatMap((p) => {
          const a = pickAsset(r.assets, p);
          return a ? [{ platform: p, label: PLATFORMS[p].label, name: a.name, size: a.size, url: a.url }] : [];
        });
        const used = new Set(main.map((m) => m.name));
        return {
          tag: r.tag,
          name: r.name,
          date: r.publishedAt,
          prerelease: !!r.prerelease,
          notes: r.body.slice(0, 6000),
          downloads: main,
          other: r.assets.filter((a) => !used.has(a.name)).slice(0, 20).map((a) => ({ name: a.name, size: a.size, url: a.url })),
        };
      }),
    );
  } catch {
    return NextResponse.json({ error: "Couldn’t load releases from GitHub." }, { status: 502 });
  }
}
