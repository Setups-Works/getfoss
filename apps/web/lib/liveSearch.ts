import { catalogOwners, isBlocked } from "./catalog";
import { enrichApp, getIcon, pmap, safe, searchDevelopers, searchRepos, type App } from "./github";
import { reposBatch } from "./graphql";

/** Search results straight from GitHub. Callers must have awaited ensureRuntime(). */
export async function liveRepos(q: string, n: number, skip: Set<string>): Promise<App[]> {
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

export async function liveDevs(q: string, n: number): Promise<{ login: string; avatar: string }[]> {
  const local = catalogOwners(q, n);
  const live = await safe(searchDevelopers(q, n), []);
  const seen = new Set<string>();
  return [...local, ...live]
    .map((d) => ({ login: d.login, avatar: d.avatar }))
    .filter((d) => !isBlocked(`${d.login}/x`) && (seen.has(d.login.toLowerCase()) ? false : seen.add(d.login.toLowerCase())))
    .slice(0, n);
}
