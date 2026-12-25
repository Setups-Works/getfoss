import { SITE } from "./site";
import { cache } from "react";
import { catalogByOwner, catalogGet, isDaily } from "./catalog";
import { getApp, getDeveloper, getDeveloperRepos, getIndexedReleases } from "./ecosystems";
import { downloadsOf, GhError, type App, type Developer, type Release, getLatestRelease, getRepo } from "./github";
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
 * live: also ask GitHub for the newest release of an app the daily job does not check (see liveRelease).
 */
export async function loadReleases(owner: string, repo: string, n = 100, live = false): Promise<Release[]> {
  const known = catalogGet(`${owner}/${repo}`);
  const current = known && catalogRelease(known);
  const own = SITE.repo.toLowerCase().endsWith(`/${owner}/${repo}`.toLowerCase());
  let list: Release[] = [];
  let failed: unknown;
  try {
    list = await getIndexedReleases(owner, repo, n);
  } catch (e) {
    if (!(e instanceof GhError && e.missing)) failed = e;
  }
  // GetFoss's own newest release comes straight from GitHub: the app's update check depends on it,
  // and the index can lag behind or not have the project at all
  const newest = own ? await getLatestRelease(owner, repo, 600, true) : live ? await liveRelease(owner, repo) : null;
  if (failed && !current && !newest) throw failed; // could not ask, which is not the same as having no releases
  return [current, newest].reduce<Release[]>((all, r) => (r && !all.some((x) => x.tag === r.tag) ? [r, ...all] : all), list);
}

/**
 * The newest stable release from GitHub, for apps the daily job does not check: the index can be weeks behind or have
 * no releases at all. One anonymous call an hour per app, from a limited allowance. null = none, or could not ask.
 */
const liveRelease = async (owner: string, repo: string): Promise<Release | null> =>
  isDaily(`${owner}/${repo}`) ? null : getLatestRelease(owner, repo, 3600, true, true, true);

/** The release to offer for download: the catalog's version if it lists the app, else the newest stable one. */
async function latestRelease(owner: string, repo: string): Promise<Release | null> {
  const newest = await liveRelease(owner, repo);
  if (newest) return newest;
  const list = await loadReleases(owner, repo, 10).catch(() => []); // few: parsing 100 costs too much CPU
  const version = catalogGet(`${owner}/${repo}`)?.version;
  const pick = list.find((r) => r.tag === version) ?? list.find((r) => !r.prerelease) ?? null;
  if (!pick || pick.body || !isDaily(`${owner}/${repo}`)) return pick;
  // the index has no notes for this release (it lags, or does not know the repo): one cached call asks GitHub for them
  const live = await getLatestRelease(owner, repo, 3600, true, true);
  return live && live.tag === pick.tag ? { ...pick, body: live.body, publishedAt: pick.publishedAt || live.publishedAt } : pick;
}

/**
 * Everything an app page needs: the catalog first, then ecosyste.ms, then GitHub for repos the index does not have.
 * Throws GhError(404) for a repo none of them has. Memoised per request.
 */
export const loadRepo = cache(async (owner: string, repo: string): Promise<RepoView> => {
  const known = catalogGet(`${owner}/${repo}`);
  // if GitHub can't help either, the index's own answer (missing, or busy) is the one to report
  let app = known ?? (await getApp(owner, repo).catch((e) => getRepo(owner, repo).catch(() => { throw e; })));
  if (known && !isDaily(known.fullName)) {
    // a manually added app is stored as it was that day: its stars, license and dates need asking for again
    const now = await getRepo(owner, repo).catch(() => null);
    if (now) app = { ...known, stars: now.stars, forks: now.forks, license: now.license || known.license, pushedAt: now.pushedAt, language: now.language, description: known.description || now.description, topics: known.topics.length ? known.topics : now.topics };
  }
  const release = await latestRelease(owner, repo);
  if (!known || isDaily(known.fullName) || !release || release.tag === known.version) return { app, release };
  // a manually added app with a newer release than when it was added
  return { app: { ...app, version: release.tag, downloads: { ...(app.downloads?.web ? { web: app.downloads.web } : {}), ...downloadsOf(release) } }, release };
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
