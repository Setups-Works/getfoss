/**
 * Where the website gets everything that is not in the catalog: the free ecosyste.ms indexes of GitHub.
 * No GitHub token and no GitHub API allowance. Their copy can lag behind GitHub, so callers prefer the
 * catalog where it has the app (see lib/repo.ts).
 */
import { GhError, sha256Of, type App, type Developer, type Release, type RepoAdvisory } from "./github";
import { platformsFromAssets } from "./platforms";

const REPOS = "https://repos.ecosyste.ms/api/v1/hosts/GitHub";
const ADVISORIES = "https://advisories.ecosyste.ms/api/v1/advisories";

/**
 * Throws GhError: 404 = not in the index, anything else = could not ask. Not kept in Next's data cache:
 * every entry is a cache write, which free hosting plans limit (Cloudflare KV, Vercel ISR writes).
 */
async function eco<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(8000) }).catch(() => null);
  if (!res?.ok) throw new GhError(res?.status ?? 503, url);
  return (await res.json()) as T;
}

const repoUrl = (owner: string, repo: string) => `${REPOS}/repositories/${encodeURIComponent(`${owner}/${repo}`)}`;

/** ecosyste.ms writes licence ids in lower case: "apache-2.0" → "Apache-2.0". */
function spdx(id: unknown): string {
  if (typeof id !== "string" || /^(other|noassertion)$/i.test(id)) return "";
  const known = ["Apache-2.0", "Artistic-2.0", "BlueOak-1.0.0", "Unlicense", "Zlib", "Vim", "MulanPSL-2.0"];
  return known.find((k) => k.toLowerCase() === id.toLowerCase())
    ?? id.toUpperCase().replace(/-ONLY$/, "-only").replace(/-OR-LATER$/, "-or-later").replace("-CLAUSE", "-Clause");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toApp(r: any): App {
  const [o, n] = String(r.full_name).split("/");
  return {
    owner: o,
    name: n,
    fullName: r.full_name,
    description: r.description ?? "",
    stars: r.stargazers_count ?? 0,
    forks: r.forks_count ?? 0,
    license: spdx(r.license),
    topics: Array.isArray(r.topics) ? r.topics : [],
    avatar: r.icon_url ?? `https://github.com/${o}.png`,
    language: r.language ?? null,
    homepage: r.homepage || null,
    url: r.html_url ?? `https://github.com/${r.full_name}`,
    pushedAt: r.pushed_at ?? r.updated_at ?? new Date().toISOString(),
  };
}

export async function getApp(owner: string, repo: string): Promise<App> {
  return toApp(await eco(repoUrl(owner, repo)));
}

/** Published releases, newest first. */
export async function getIndexedReleases(owner: string, repo: string, n = 30): Promise<Release[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const list = await eco<any[]>(`${repoUrl(owner, repo)}/releases?per_page=${n}`);
  return list
    .filter((r) => !r.draft)
    .map((r): Release => ({
      tag: r.tag_name,
      name: r.name || r.tag_name,
      body: r.body ?? "",
      publishedAt: r.published_at ?? r.created_at ?? "",
      prerelease: !!r.prerelease,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      assets: (r.assets ?? []).map((a: any) => ({
        name: a.name,
        size: a.size,
        url: a.browser_download_url,
        downloads: a.download_count ?? 0,
        platforms: platformsFromAssets([a.name]),
        sha256: sha256Of(a.digest),
      })),
    }))
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** Owner profile (user or organisation). The index has no follower counts. */
export async function getDeveloper(login: string): Promise<Developer> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const o = await eco<any>(`${REPOS}/owners/${encodeURIComponent(login)}`);
  return {
    login: o.login,
    name: o.name || o.login,
    avatar: o.icon_url ?? `https://github.com/${o.login}.png`,
    type: o.kind === "organization" ? "Organization" : "User",
    bio: o.description ?? "",
    url: o.html_url ?? `https://github.com/${o.login}`,
    followers: 0,
    publicRepos: o.repositories_count ?? 0,
    blog: o.website ?? "",
  };
}

/** An owner's repos, most-starred first, forks and archived skipped. */
export async function getDeveloperRepos(login: string): Promise<App[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const list = await eco<any[]>(`${REPOS}/owners/${encodeURIComponent(login)}/repositories?per_page=100&sort=stargazers_count&order=desc`);
  return list.filter((r) => r.full_name && !r.fork && !r.archived).map(toApp);
}

/** Published security advisories for a repository. null = could not ask. */
export async function getAdvisories(owner: string, repo: string): Promise<RepoAdvisory[] | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list = await eco<any[]>(`${ADVISORIES}?repository_url=${encodeURIComponent(`https://github.com/${owner}/${repo}`)}&per_page=20`);
    return list.filter((a) => !a.withdrawn_at).map((a) => {
      const ghsa = (a.identifiers as string[] | undefined)?.find((i) => i.startsWith("GHSA-"));
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const vulnerabilities = (a.packages ?? []).flatMap((p: any) => p.versions ?? []).map((v: any) => ({ patched_versions: v.first_patched_version ?? null }));
      return {
        ghsa_id: ghsa ?? a.uuid,
        summary: a.title,
        severity: a.severity?.toLowerCase() ?? null,
        html_url: ghsa ? `https://github.com/advisories/${ghsa}` : a.url,
        vulnerabilities,
      };
    });
  } catch {
    return null;
  }
}
