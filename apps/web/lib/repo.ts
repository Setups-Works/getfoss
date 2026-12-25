import { SITE } from "./site";
import { cache } from "react";
import { catalogByOwner, catalogGet } from "./catalog";
import { getApp, getDeveloper, getDeveloperRepos, getIndexedReleases } from "./ecosystems";
import { GhError, type App, type Developer, type Release, getLatestRelease } from "./github";
import { platformsFromAssets } from "./platforms";

export interface RepoView { app: App; release: Release | null }

/** The release the catalog recorded: main downloads only, with no notes or date. */
function catalogRelease(app: App): Release | null {
  const files = Object.values(app.downloads ?? {}).filter((d) => d.file);
  if (!app.version || !files.length) return null;
  const assets = [...new Map(files.map((d) => [d.url, d])).values()]
    .map((d) => ({ name: d.name, size: d.size, url: d.url, downloads: 0, platforms: platformsFromAssets([d.name]) }));
  return { tag: app.version, name: app.version, body: "", publishedAt: "", assets };
}

/**
 * Releases, newest first. The catalog is read from GitHub daily and ecosyste.ms often lags behind it,
 * so when the index has not seen the catalog's version yet, that version goes on top.
 */
export async function loadReleases(owner: string, repo: string, n = 100): Promise<Release[]> {
  const known = catalogGet(`${owner}/${repo}`);
  const current = known && catalogRelease(known);
  let list: Release[];
  try {
    list = await getIndexedReleases(owner, repo, n);
  } catch (e) {
    if (current) return [current];
    if (e instanceof GhError && e.missing) return [];
    throw e;
  }
  // GetFoss's own newest release comes straight from GitHub: the app's update check depends on it,
  // and the index can lag behind or not have the project at all
  const own = SITE.repo.toLowerCase().endsWith(`/${owner}/${repo}`.toLowerCase());
  const newest = own ? await getLatestRelease(owner, repo, 600, true) : null;
  return [current, newest].reduce<Release[]>((all, r) => (r && !all.some((x) => x.tag === r.tag) ? [r, ...all] : all), list);
}

/** The release to offer for download: the catalog's version if it lists the app, else the newest stable one. */
async function latestRelease(owner: string, repo: string): Promise<Release | null> {
  const list = await loadReleases(owner, repo, 10).catch(() => []); // few: parsing 100 costs too much CPU
  const version = catalogGet(`${owner}/${repo}`)?.version;
  const pick = list.find((r) => r.tag === version) ?? list.find((r) => !r.prerelease) ?? null;
  if (pick?.body || !list.length || (!pick && version)) return pick;
  // The index may have only prereleases or lack notes. Reuse the cached anonymous lookup.
  const live = await getLatestRelease(owner, repo, 3600, true, true);
  if (!pick) return live;
  return live && live.tag === pick.tag ? { ...pick, body: live.body, publishedAt: pick.publishedAt || live.publishedAt } : pick;
}

/**
 * Everything an app page needs: the catalog first, ecosyste.ms for the rest. GitHub can fill gaps in the release index.
 * Throws GhError(404) for a repo neither of them has. Memoised per request.
 */
export const loadRepo = cache(async (owner: string, repo: string): Promise<RepoView> => {
  const app = catalogGet(`${owner}/${repo}`) ?? (await getApp(owner, repo));
  return { app, release: await latestRelease(owner, repo) };
});

/** Developer profile. Throws GhError(404) only if neither source knows the account. */
export const loadDeveloper = cache(async (login: string): Promise<Developer> => {
  try {
    return await getDeveloper(login);
  } catch (e) {
    const [first, ...rest] = catalogByOwner(login);
    if (!first) throw e;
    return {
      login: first.owner, name: first.owner, avatar: first.avatar, type: "User", bio: "",
      url: `https://github.com/${first.owner}`, followers: 0, publicRepos: rest.length + 1, blog: "",
    };
  }
});

/** A developer's repos; catalog entries replace the index's copy because they carry downloads. */
export async function loadDeveloperRepos(login: string): Promise<App[]> {
  const listed = catalogByOwner(login);
  const indexed = await getDeveloperRepos(login).catch(() => []);
  const have = new Set(listed.map((a) => a.fullName.toLowerCase()));
  return [...listed, ...indexed.filter((a) => !have.has(a.fullName.toLowerCase()))].sort((a, b) => b.stars - a.stars);
}
