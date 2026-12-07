import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import Link from "next/link";
import { Grid } from "@/components/AppTile";
import { DevGrid, type DevLite } from "@/components/DevTile";
import { SearchFilters, type SearchType } from "@/components/SearchFilters";
import { enrichApp, getIcon, pmap, safe, searchRepos, searchDevelopers, type App } from "@/lib/github";
import { reposBatch } from "@/lib/graphql";
import { isBlocked, catalogOwners, catalogReady, catalogSearch } from "@/lib/catalog";
import { isPlatform, type PlatformId } from "@/lib/platforms";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Sp> }): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false, follow: true } };
}

type Sp = { q?: string; type?: string; platform?: string };

async function liveRepos(q: string, n: number, skip: Set<string>): Promise<App[]> {
  const found = (await safe(searchRepos(q, n + skip.size), [])).filter((a) => !skip.has(a.fullName) && !isBlocked(a.fullName)).slice(0, n);
  // give each result its real icon + platform, like catalog entries
  // one GraphQL request for every repo's release + files; icons from raw README (no API calls)
  const batch = await reposBatch(found.map((a) => a.fullName));
  return pmap(found, 8, async (a) => {
    const hit = batch.get(a.fullName.toLowerCase());
    if (!hit && batch.size === 0) return enrichApp(a).catch(() => a); // GraphQL unavailable: REST fallback
    return { ...(hit?.app ?? a), icon: await getIcon(a.owner, a.name).catch(() => undefined) };
  });
}

async function liveDevs(q: string, n: number): Promise<DevLite[]> {
  const local = catalogOwners(q, n);
  const live = await safe(searchDevelopers(q, n), []);
  const seen = new Set<string>();
  return [...local.map((d) => ({ login: d.login, avatar: d.avatar })), ...live]
    .filter((d) => !isBlocked(`${d.login}/x`) && (seen.has(d.login.toLowerCase()) ? false : seen.add(d.login.toLowerCase())))
    .slice(0, n);
}

export default async function Search({ searchParams }: { searchParams: Promise<Sp> }) {
  await ensureRuntime();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const type: SearchType = (["apps", "repos", "devs"] as const).includes(sp.type as "apps") ? (sp.type as SearchType) : "all";
  const platform: PlatformId | undefined = sp.platform && isPlatform(sp.platform) ? sp.platform : undefined;

  if (!q) {
    return (
      <section className="sec" style={{ marginTop: 24 }}>
        <div className="sec-h"><h2>Search</h2></div>
        <div className="empty">Type something to search apps, repositories and developers.</div>
      </section>
    );
  }

  const wantApps = type === "all" || type === "apps";
  const catHits = wantApps ? (catalogReady ? catalogSearch(q, type === "apps" ? 60 : 12, platform) : []) : [];
  const catIds = new Set(catHits.map((a) => a.fullName));

  const [liveAll, devs] = await Promise.all([
    wantApps || type === "repos" ? liveRepos(q, type === "all" ? 12 : 24, catIds) : Promise.resolve([] as App[]),
    type === "devs" || type === "all" ? liveDevs(q, type === "devs" ? 24 : 6) : Promise.resolve([] as DevLite[]),
  ]);

  // No barriers: any repo with installable release files counts as an app, even without a license / many stars.
  const liveApps = liveAll.filter((a) => a.downloads && (!platform || a.downloads[platform]));
  const appHits = wantApps ? [...catHits, ...liveApps].slice(0, type === "apps" ? 60 : 12) : [];
  const repos = type === "repos" || type === "all" ? liveAll : [];

  const total = appHits.length + repos.length + devs.length;
  const noneText = (what: string) => <>No {what} found for “{q}”. Check the spelling, or try another filter.</>;

  return (
    <section className="sec" style={{ marginTop: 24 }}>
      <div className="sec-h">
        <h2>Results for “{q}”</h2>
        <span style={{ fontSize: 14 }}>{total} result{total === 1 ? "" : "s"}</span>
      </div>
      <SearchFilters q={q} type={type} platform={platform} />

      {(type === "all" || type === "apps") && (
        <div className="res-sec">
          {type === "all" && <h3 className="res-h">Apps</h3>}
          <Grid apps={appHits} platform={platform} empty={noneText(platform ? `${platform} apps` : "apps")} />
          {type === "all" && appHits.length >= 12 && (
            <p style={{ marginTop: 12 }}><Link className="link" href={`/search?q=${encodeURIComponent(q)}&type=apps`}>See all apps →</Link></p>
          )}
        </div>
      )}

      {(type === "all" || type === "devs") && (devs.length > 0 || type === "devs") && (
        <div className="res-sec">
          {type === "all" && <h3 className="res-h">Developers</h3>}
          <DevGrid devs={devs} empty={`No developers found for “${q}”.`} />
        </div>
      )}

      {(type === "all" || type === "repos") && (repos.length > 0 || type === "repos") && (
        <div className="res-sec">
          {type === "all" && <h3 className="res-h">Repositories</h3>}
          <p className="res-note">All public repositories, including ones without an open-source license.</p>
          <Grid apps={repos} empty={noneText("repositories")} />
        </div>
      )}
    </section>
  );
}
