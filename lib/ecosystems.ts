import type { App, Developer } from "./github";

/**
 * Fallback source when GitHub itself is rate-limiting: the free ecosyste.ms index mirrors repo metadata.
 * It has no release files, so pages built from it show the repo without direct downloads. Never throws.
 */
export async function mirrorRepo(owner: string, repo: string): Promise<App | null> {
  try {
    const res = await fetch(`https://repos.ecosyste.ms/api/v1/hosts/GitHub/repositories/${encodeURIComponent(`${owner}/${repo}`)}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86_400 },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const r = await res.json();
    return r?.full_name ? mapRepo(r) : null;
  } catch {
    return null;
  }
}

const BASE = "https://repos.ecosyste.ms/api/v1/hosts/GitHub";
const SPDX_OTHER = new Set(["other", "NOASSERTION"]);

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRepo(r: any): App {
  const [o, n] = String(r.full_name).split("/");
  return {
      owner: o,
      name: n,
      fullName: r.full_name,
      description: r.description ?? "",
      stars: r.stargazers_count ?? 0,
      forks: r.forks_count ?? 0,
      license: r.license && !SPDX_OTHER.has(r.license) ? String(r.license) : "",
      topics: Array.isArray(r.topics) ? r.topics : [],
      avatar: r.icon_url ?? `https://github.com/${o}.png`,
      language: r.language ?? null,
      homepage: r.homepage || null,
      url: r.html_url ?? `https://github.com/${r.full_name}`,
      pushedAt: r.pushed_at ?? r.updated_at ?? new Date().toISOString(),
  };
}

async function eco<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(BASE + path, { headers: { Accept: "application/json" }, next: { revalidate: 86_400 }, signal: AbortSignal.timeout(8000) });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

/** Owner profile (user or org) from the mirror. */
export async function mirrorOwner(login: string): Promise<Developer | null> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const o = await eco<any>(`/owners/${encodeURIComponent(login)}`);
  if (!o?.login) return null;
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

/** An owner's repos from the mirror (no release files). Most-starred first, forks and archived skipped. */
export async function mirrorOwnerRepos(login: string): Promise<App[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const list = await eco<any[]>(`/owners/${encodeURIComponent(login)}/repositories?per_page=100&sort=stargazers_count&order=desc`);
  return (list ?? []).filter((r) => r.full_name && !r.fork && !r.archived).map(mapRepo);
}
