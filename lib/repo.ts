import { cache } from "react";
import { mirrorRepo } from "./ecosystems";
import { GhError, getApp, getLatestRelease, type App, type Release } from "./github";
import { reposBatch } from "./graphql";

export interface RepoView { app: App; release: Release | null; degraded: boolean }

/**
 * Everything an app page needs, with the cheapest source first:
 *   1. GraphQL: repo + latest release + files in ONE call
 *   2. REST (2 calls), which also tells us whether the repo really doesn't exist (404)
 *   3. ecosyste.ms mirror when GitHub is rate-limiting (page shows without downloads, flagged `degraded`)
 * Throws GhError(404) only for a repo that really is missing. Memoised per request.
 */
export const loadRepo = cache(async (owner: string, repo: string): Promise<RepoView> => {
  const hit = (await reposBatch([`${owner}/${repo}`])).get(`${owner}/${repo}`.toLowerCase());
  if (hit) return { app: hit.app, release: hit.release, degraded: false };
  try {
    const app = await getApp(owner, repo);
    return { app, release: await getLatestRelease(owner, repo), degraded: false };
  } catch (e) {
    if (e instanceof GhError && e.missing) throw e;
    const mirror = await mirrorRepo(owner, repo);
    if (mirror) return { app: mirror, release: null, degraded: true };
    throw e;
  }
});

import { mirrorOwner, mirrorOwnerRepos } from "./ecosystems";
import { getDeveloper, getDeveloperRepos, type Developer } from "./github";
import { ownerProfile, userRepos } from "./graphql";

/** Developer profile: GraphQL → REST → ecosyste.ms. Throws GhError(404) only if the account really doesn't exist. */
export const loadDeveloper = cache(async (login: string): Promise<Developer> => {
  try {
    const d = await ownerProfile(login);
    if (d) return d;
  } catch { /* try REST next */ }
  try {
    return await getDeveloper(login);
  } catch (e) {
    if (e instanceof GhError && e.missing) throw e;
    const m = await mirrorOwner(login);
    if (m) return m;
    throw e;
  }
});

/** A developer's repos with release files: GraphQL (1 call) → REST list → ecosyste.ms list (no release files). */
export async function loadDeveloperRepos(login: string): Promise<App[]> {
  try {
    return (await userRepos(login)).map((r) => r.app);
  } catch { /* fall through */ }
  try {
    return await getDeveloperRepos(login, 100);
  } catch { /* fall through */ }
  return mirrorOwnerRepos(login);
}
