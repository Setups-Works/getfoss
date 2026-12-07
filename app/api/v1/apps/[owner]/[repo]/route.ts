import { NextResponse } from "next/server";
import type { AppDownload, DetailResponse } from "@/lib/apiTypes";
import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogGet, catalogSimilar, isBlocked } from "@/lib/catalog";
import { GhError, pickAsset, type App } from "@/lib/github";
import { summary } from "@/lib/mobileApi";
import { PLATFORM_ORDER } from "@/lib/platforms";
import { allow, tooMany } from "@/lib/ratelimit";
import { loadRepo } from "@/lib/repo";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(req: Request, { params }: { params: Promise<{ owner: string; repo: string }> }) {
  if (!allow(req, "v1-app", 60)) return tooMany();
  const { owner, repo } = await params;
  if (!/^[\w.-]+\/[\w.-]+$/.test(`${owner}/${repo}`)) return fail("Bad repo", 400);
  await ensureRuntime();
  if (isBlocked(`${owner}/${repo}`)) return fail("App not found", 404);

  // Listed apps come straight from the catalog (no GitHub calls); anything else is looked up live.
  let app: App | undefined = catalogGet(`${owner}/${repo}`);
  let downloads: AppDownload[] = [];
  if (app) {
    downloads = PLATFORM_ORDER.flatMap((platform) => {
      const d = app!.downloads?.[platform];
      return d?.file ? [{ platform, name: d.name, size: d.size, url: d.url }] : [];
    });
  } else {
    try {
      const view = await loadRepo(owner, repo);
      app = view.app;
      downloads = PLATFORM_ORDER.filter((p) => p !== "web").flatMap((platform) => {
        const a = view.release && pickAsset(view.release.assets, platform);
        return a ? [{ platform, name: a.name, size: a.size, url: a.url }] : [];
      });
    } catch (e) {
      return e instanceof GhError && !e.missing ? fail("GitHub is busy. Try again shortly.", 503) : fail("App not found", 404);
    }
  }

  const body: DetailResponse = {
    app: { ...summary(app), forks: app.forks, topics: app.topics, url: app.url, homepage: app.homepage },
    downloads,
    screenshots: app.screenshots ?? [],
    installs: app.installs ?? [],
    similar: catalogSimilar(app, 6).map((a) => summary(a)),
  };
  return NextResponse.json(body);
}
