import { NextResponse } from "next/server";
import type { AppDownload, DetailResponse } from "@getfoss/shared/api";
import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogGet, catalogSimilar, isBlocked, isHeld } from "@/lib/catalog";
import { GhError, getIcon, getInstallCommands, getPlayPackage, getScreenshots, pickAsset, type App, type Release } from "@/lib/github";
import { summary } from "@/lib/mobileApi";
import { PLATFORM_ORDER } from "@/lib/platforms";
import { allow, tooMany } from "@/lib/ratelimit";
import { loadRepo } from "@/lib/repo";
import { securityOf } from "@/lib/security";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Everything the website's app page shows, from the same sources. */
export async function GET(req: Request, { params }: { params: Promise<{ owner: string; repo: string }> }) {
  if (!allow(req, "v1-app", 60)) return tooMany();
  const { owner, repo } = await params;
  if (!/^[\w.-]+\/[\w.-]+$/.test(`${owner}/${repo}`)) return fail("Bad repo", 400);
  await ensureRuntime();
  if (isBlocked(`${owner}/${repo}`)) return fail("App not found", 404);

  const known = catalogGet(`${owner}/${repo}`);
  let app: App;
  let release: Release | null = null;
  try {
    const view = await loadRepo(owner, repo);
    app = view.app;
    release = view.release;
  } catch (e) {
    if (!known) return e instanceof GhError && !e.missing ? fail("The app index is busy. Try again shortly.", 503) : fail("App not found", 404);
    app = known; // the index is busy but the catalog still knows this app
  }

  const [liveIcon, installs, screenshots, playId] = await Promise.all([
    known?.icon ? Promise.resolve(known.icon) : getIcon(owner, repo, false),
    known?.installs ?? getInstallCommands(owner, repo),
    known?.screenshots ?? getScreenshots(owner, repo),
    getPlayPackage(owner, repo, !!release && !!pickAsset(release.assets, "android")),
  ]);

  const downloads: AppDownload[] = PLATFORM_ORDER.filter((p) => p !== "web").flatMap((platform) => {
    const a = release ? pickAsset(release.assets, platform) : known?.downloads?.[platform];
    return a ? [{ platform, name: a.name, size: a.size, url: a.url, ...("sha256" in a && a.sha256 ? { sha256: a.sha256 } : {}) }] : [];
  });
  const used = new Set(downloads.map((d) => d.name));

  const shown: App = { ...app, icon: liveIcon, version: release?.tag ?? known?.version, description: known?.description ?? app.description };
  const security = await securityOf(app.fullName, downloads, shown.version);
  const held = isHeld(app.fullName);
  const body: DetailResponse = {
    app: { ...summary(shown), forks: app.forks, topics: app.topics, url: app.url, homepage: app.homepage },
    downloads: held ? [] : downloads,
    screenshots,
    installs: held ? [] : installs,
    similar: catalogSimilar(app, 6).map((a) => summary(a)),
    ...(release?.publishedAt ? { release: { tag: release.tag, date: release.publishedAt, notes: release.body.slice(0, 8000) } } : {}),
    files: held ? [] : (release?.assets ?? []).filter((a) => !used.has(a.name)).slice(0, 30).map((a) => ({ name: a.name, size: a.size, url: a.url, sha256: a.sha256 })),
    security,
    ...(playId ? { playId } : {}),
  };
  return NextResponse.json(body);
}
