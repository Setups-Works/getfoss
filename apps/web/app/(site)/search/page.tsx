import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { Grid } from "@/components/AppTile";
import { DevGrid, type DevLite } from "@/components/DevTile";
import { SearchFilters, type SearchType } from "@/components/SearchFilters";
import type { App } from "@/lib/github";
import { liveDevs, liveRepos } from "@/lib/liveSearch";
import { catalogReady, catalogSearch } from "@/lib/catalog";
import { searchCollection, type CollectionId } from "@/lib/collections";
import { isPlatform, type PlatformId } from "@/lib/platforms";

export const dynamic = "force-dynamic";

export async function generateMetadata({ searchParams }: { searchParams: Promise<Sp> }): Promise<Metadata> {
  const { q } = await searchParams;
  return { title: q ? `Search: ${q}` : "Search", robots: { index: false, follow: true } };
}

type Sp = { q?: string; type?: string; platform?: string };

const IN_COLLECTION: Partial<Record<SearchType, CollectionId>> = { cli: "command-line", skills: "agent-skills" };

export default async function Search({ searchParams }: { searchParams: Promise<Sp> }) {
  await ensureRuntime();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const type: SearchType = (["apps", "repos", "devs", "cli", "skills"] as const).includes(sp.type as "apps") ? (sp.type as SearchType) : "all";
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

  const collection = IN_COLLECTION[type];
  const inCollection = collection ? await searchCollection(collection, q) : [];

  const [liveAll, devs] = await Promise.all([
    wantApps || type === "repos" ? liveRepos(q, type === "all" ? 12 : 24, catIds) : Promise.resolve([] as App[]),
    type === "devs" || type === "all" ? liveDevs(q, type === "devs" ? 24 : 6) : Promise.resolve([] as DevLite[]),
  ]);

  // No barriers: any repo with installable release files counts as an app, even without a license / many stars.
  const liveApps = liveAll.filter((a) => a.downloads && (!platform || a.downloads[platform]));
  const appHits = wantApps ? [...catHits, ...liveApps].slice(0, type === "apps" ? 60 : 12) : [];
  const repos = type === "repos" || type === "all" ? liveAll : [];

  const total = appHits.length + repos.length + devs.length + inCollection.length;
  const noneText = (what: string) => <>No {what} found for “{q}”. Check the spelling, or try another filter.</>;

  return (
    <section className="sec" style={{ marginTop: 24 }}>
      <div className="sec-h">
        <h2>Results for “{q}”</h2>
        <span style={{ fontSize: 14 }}>{total} result{total === 1 ? "" : "s"}</span>
      </div>
      <SearchFilters q={q} type={type} platform={platform} />

      {collection && (
        <div className="res-sec">
          <Grid apps={inCollection} bare empty={noneText(type === "cli" ? "command-line tools" : "AI skills")} />
        </div>
      )}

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
