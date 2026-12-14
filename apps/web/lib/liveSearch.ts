import { catalogGet, catalogOwners, isBlocked } from "./catalog";
import { getApp, getDeveloper, getDeveloperRepos } from "./ecosystems";
import { pickAsset, pmap, safe, type App, type Download } from "./github";
import { PLATFORM_ORDER, type PlatformId } from "./platforms";
import { loadReleases } from "./repo";

const NAME = /^[\w.-]+$/;
const RELEASE_LOOKUPS = 8;

/**
 * Repositories beyond the catalog. ecosyste.ms has no text search, so this finds an exact "owner/name"
 * or an owner's repositories. Callers must have awaited ensureRuntime().
 */
export async function liveRepos(q: string, n: number, skip: Set<string>): Promise<App[]> {
  const parts = q.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "").split("/");
  if (!parts.every((p) => NAME.test(p))) return [];
  const found = parts.length === 2 ? await safe(getApp(parts[0], parts[1]).then((a) => [a]), [])
    : parts.length === 1 ? await safe(getDeveloperRepos(parts[0]), [])
    : [];
  const shown = found.filter((a) => !skip.has(a.fullName) && !isBlocked(a.fullName)).slice(0, n);
  // A free Worker may make 50 requests and little CPU per page: look up releases for the top few only.
  return pmap(shown, 6, async (a, i) => {
    const known = catalogGet(a.fullName);
    if (known) return known;
    const release = i < RELEASE_LOOKUPS ? (await loadReleases(a.owner, a.name, 3).catch(() => [])).find((r) => !r.prerelease) : undefined;
    const downloads: Partial<Record<PlatformId, Download>> = {};
    for (const id of PLATFORM_ORDER) {
      const asset = release && id !== "web" ? pickAsset(release.assets, id) : undefined;
      if (asset) downloads[id] = { url: asset.url, name: asset.name, size: asset.size, file: true };
    }
    // the owner's avatar, which needs no request of its own (a README lookup per result needs several)
    return { ...a, icon: a.avatar, version: release?.tag, downloads: Object.keys(downloads).length ? downloads : undefined };
  });
}

export async function liveDevs(q: string, n: number): Promise<{ login: string; avatar: string }[]> {
  const local = catalogOwners(q, n);
  const exact = NAME.test(q.trim()) ? await getDeveloper(q.trim()).catch(() => null) : null;
  const seen = new Set<string>();
  return [...(exact ? [exact] : []), ...local]
    .map((d) => ({ login: d.login, avatar: d.avatar }))
    .filter((d) => !isBlocked(`${d.login}/x`) && (seen.has(d.login.toLowerCase()) ? false : seen.add(d.login.toLowerCase())))
    .slice(0, n);
}
