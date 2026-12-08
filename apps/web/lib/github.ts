import type { App, Download } from "@getfoss/shared/types";
export type { App, Download };
import { CONFIG_FILES, configPackage, playPackage, playUrl } from "./playstore";
import type { CategoryId } from "./categories";
import { githubToken } from "./auth";
import { cacheGet, cacheSet } from "./diskcache";
import { PLATFORMS, type PlatformId, platformsFromAssets } from "./platforms";

const API = "https://api.github.com";



export interface Asset {
  name: string;
  size: number;
  url: string;
  downloads: number;
  platforms: PlatformId[];
  /** GitHub's SHA-256 of the file, hex (absent on old uploads) */
  sha256?: string;
}

export interface Release {
  tag: string;
  name: string;
  body: string;
  publishedAt: string;
  prerelease?: boolean;
  assets: Asset[];
}

/** "sha256:ab12…" → "ab12…" */
export const sha256Of = (digest: unknown): string | undefined => (typeof digest === "string" ? digest.match(/^sha256:([0-9a-f]{64})$/i)?.[1].toLowerCase() : undefined);

/** status 404 = really missing; 403/429 = rate limited (temporary). */
export class GhError extends Error {
  constructor(public status: number, path: string) {
    super(`GitHub ${status} for ${path}`);
  }
  get missing() { return this.status === 404; }
}

/**
 * REST call with a persistent cache:
 *  - fresh entry (< revalidate seconds): no request at all
 *  - stale entry: conditional request (If-None-Match); a 304 is free and does not count against the rate limit
 *  - rate limited / GitHub down: serve the stale copy instead of failing
 */
async function gh<T>(path: string, revalidate = 3600): Promise<T> {
  const hit = cacheGet(path);
  if (hit && Date.now() - hit.at < revalidate * 1000) return JSON.parse(hit.body) as T;
  const token = await githubToken();
  let res: Response;
  try {
    res = await fetch(API + path, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(hit?.etag ? { "If-None-Match": hit.etag } : {}),
      },
      cache: "no-store",
    });
  } catch (e) {
    if (hit) return JSON.parse(hit.body) as T;
    throw e;
  }
  if (res.status === 304 && hit) {
    cacheSet(path, { ...hit, at: Date.now() });
    return JSON.parse(hit.body) as T;
  }
  if (!res.ok) {
    if (hit && res.status !== 404) return JSON.parse(hit.body) as T; // stale-if-error
    throw new GhError(res.status, path);
  }
  const body = await res.text();
  cacheSet(path, { etag: res.headers.get("etag") ?? undefined, at: Date.now(), body });
  return JSON.parse(body) as T;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function toApp(r: any): App {
  return {
    owner: r.owner.login,
    name: r.name,
    fullName: r.full_name,
    description: r.description ?? "",
    stars: r.stargazers_count,
    forks: r.forks_count,
    license: r.license?.spdx_id && r.license.spdx_id !== "NOASSERTION" ? r.license.spdx_id : "",
    topics: r.topics ?? [],
    avatar: r.owner.avatar_url,
    language: r.language,
    homepage: r.homepage || null,
    url: r.html_url,
    pushedAt: r.pushed_at,
  };
}

/** Free/open-source only: must have an identifiable license. */
const isOpen = (a: App) => a.license !== "";

export async function pmap<T, R>(items: T[], limit: number, fn: (t: T, index: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const k = i++;
        out[k] = await fn(items[k], k);
      }
    }),
  );
  return out;
}

async function search(q: string, perPage: number, page = 1, licensedOnly = true): Promise<App[]> {
  const data = await gh<{ items: unknown[] }>(
    `/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=${perPage}&page=${page}`,
  );
  const apps = data.items.map(toApp);
  return licensedOnly ? apps.filter(isOpen) : apps;
}

const JUNK = /(source|src|debug|sha\d*|checksum|\.sig|\.asc|\.sbom|\.blockmap|\.yml|\.txt|\.json)/i;

/** Best release file for a platform (skips checksums, sources, debug builds). */
export function pickAsset(assets: Asset[], id: PlatformId): Asset | undefined {
  const re = PLATFORMS[id].asset;
  return assets.find((a) => re.test(a.name) && !JUNK.test(a.name));
}

export async function getPlatformApps(id: PlatformId, perPage = 8): Promise<App[]> {
  const p = PLATFORMS[id];
  const lists = await Promise.all(
    p.topics.map((t) => search(`topic:${t} stars:>${p.minStars} archived:false fork:false`, Math.min(100, perPage * 3))),
  );
  const seen = new Set<string>();
  const candidates = lists
    .flat()
    .filter((a) => (seen.has(a.fullName) ? false : seen.add(a.fullName)))
    .sort((a, b) => b.stars - a.stars)
    .slice(0, perPage * 2);

  if (id === "web") {
    return candidates.slice(0, perPage).map((a) => ({
      ...a,
      download: { url: a.homepage || a.url, name: a.homepage ? "Website" : "Source", size: 0, file: false },
    }));
  }

  const withDl = await Promise.all(
    candidates.map(async (a): Promise<App | null> => {
      const rel = await getLatestRelease(a.owner, a.name);
      const asset = rel && pickAsset(rel.assets, id);
      return asset
        ? { ...a, version: rel.tag, download: { url: asset.url, name: asset.name, size: asset.size, file: true } }
        : null;
    }),
  );
  return withDl.filter((a): a is App => a !== null).slice(0, perPage);
}

/** Candidate repos for a platform: `pages` x 100 results per topic. Used by the ingest job. */
export async function discoverPlatform(id: PlatformId, pages = 2): Promise<App[]> {
  const p = PLATFORMS[id];
  const jobs = p.topics.flatMap((t) => Array.from({ length: pages }, (_, k) => ({ t, page: k + 1 })));
  const lists: App[][] = [];
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
  for (const j of jobs) {
    // sequential + spaced: the search API allows ~30 requests/minute
    let got: App[] | null = null;
    for (let attempt = 1; attempt <= 3 && !got; attempt++) {
      try {
        got = await search(`topic:${j.t} stars:>${p.minStars} archived:false fork:false`, 100, j.page);
      } catch (e) {
        console.warn(`  search ${id}/${j.t} p${j.page} failed (try ${attempt}): ${(e as Error).message}`);
        await sleep(20_000);
      }
    }
    lists.push(got ?? []);
    await sleep(2500);
  }
  const seen = new Set<string>();
  return lists.flat().filter((a) => (seen.has(a.fullName) ? false : seen.add(a.fullName)));
}

/** "setups works" → ["setups works", "setups-works", "setupsworks"]: people type names loosely. */
function nameVariants(q: string): string[] {
  const t = q.trim();
  return [...new Set([t, t.replace(/\s+/g, "-"), t.replace(/\s+/g, "")])].filter((v) => /^[\w.\- ]+$/.test(v));
}

/**
 * Repository search for the Repositories filter: ANY public repo (licensed or not), with
 * owner/name matches ranked first, then looser description/topic matches.
 */
export async function searchRepos(q: string, n = 24): Promise<App[]> {
  const vs = nameVariants(q);
  const dashed = vs.find((v) => !v.includes(" ")) ?? vs[0];
  const jobs: Promise<App[]>[] = [];
  for (const v of vs.filter((x) => !x.includes(" "))) {
    jobs.push(search(`user:${v} archived:false fork:false`, 30, 1, false).catch(() => [])); // an owner's repos
    jobs.push(search(`${v} in:name archived:false fork:false`, 30, 1, false).catch(() => [])); // name matches
  }
  jobs.push(search(`${q} in:name,description,topics archived:false fork:false stars:>5`, 30, 1, false).catch(() => []));
  const lists = await Promise.all(jobs);
  const norm = (x: string) => x.toLowerCase().replace(/[\s_.-]+/g, "");
  const want = norm(dashed);
  const seen = new Map<string, { a: App; s: number }>();
  for (const a of lists.flat()) {
    if (seen.has(a.fullName)) continue;
    const owner = norm(a.owner), name = norm(a.name);
    const score = (owner === want ? 100 : 0) + (name === want ? 90 : name.includes(want) ? 50 : 0) + (owner.includes(want) ? 30 : 0) + Math.log10(a.stars + 1);
    seen.set(a.fullName, { a, s: score });
  }
  return [...seen.values()].sort((x, y) => y.s - x.s).slice(0, n).map((x) => x.a);
}

/** Live GitHub search (any repo with a license, no star minimum). Throws on API errors. */
export function searchApps(query: string, perPage = 24): Promise<App[]> {
  return search(`${query} in:name,description,topics archived:false fork:false`, perPage);
}

export interface Developer {
  login: string;
  name: string;
  avatar: string;
  type: string; // "User" | "Organization"
  bio: string;
  url: string;
  followers: number;
  publicRepos: number;
  blog: string;
}

export async function searchDevelopers(q: string, n = 12): Promise<Developer[]> {
  // exact login hits first ("setups works" → the Setups-Works org), then GitHub's fuzzy user search
  const exact = (
    await Promise.all(nameVariants(q).filter((v) => !v.includes(" ")).map((v) => getDeveloper(v).catch(() => null)))
  ).filter((d): d is Developer => d !== null);
  const fuzzy = await searchDevelopersFuzzy(q, n);
  const seen = new Set<string>();
  return [...exact, ...fuzzy].filter((d) => (seen.has(d.login.toLowerCase()) ? false : seen.add(d.login.toLowerCase()))).slice(0, n);
}

async function searchDevelopersFuzzy(q: string, n: number): Promise<Developer[]> {
  const data = await gh<{ items: { login: string; avatar_url: string; type: string; html_url: string }[] }>(
    `/search/users?q=${encodeURIComponent(q + " in:login,name")}&per_page=${n}`,
  );
  return data.items.map((u) => ({
    login: u.login, name: u.login, avatar: u.avatar_url, type: u.type, bio: "", url: u.html_url, followers: 0, publicRepos: 0, blog: "",
  }));
}

export async function getDeveloper(login: string): Promise<Developer> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const u = await gh<any>(`/users/${login}`);
  return {
    login: u.login, name: u.name || u.login, avatar: u.avatar_url, type: u.type, bio: u.bio ?? "", url: u.html_url,
    followers: u.followers ?? 0, publicRepos: u.public_repos ?? 0, blog: u.blog ?? "",
  };
}

/** All of a developer's public, non-fork repos (licensed or not), most-starred first. */
export async function getDeveloperRepos(login: string, n = 60): Promise<App[]> {
  const pages = Math.ceil(n / 100) || 1;
  const lists = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      gh<any[]>(`/users/${encodeURIComponent(login)}/repos?per_page=100&page=${i + 1}&sort=pushed&type=owner`).catch(() => []),
    ),
  );
  return lists
    .flat()
    .filter((r) => !r.fork && !r.disabled)
    .map(toApp)
    .sort((x, y) => y.stars - x.stars || +new Date(y.pushedAt) - +new Date(x.pushedAt))
    .slice(0, n);
}

export async function getApp(owner: string, repo: string): Promise<App> {
  return toApp(await gh(`/repos/${owner}/${repo}`));
}

export async function getLatestRelease(owner: string, repo: string, revalidate = 3600): Promise<Release | null> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const r = await gh<any>(`/repos/${owner}/${repo}/releases/latest`, revalidate);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const assets: Asset[] = (r.assets ?? []).map((a: any) => ({
      name: a.name,
      size: a.size,
      url: a.browser_download_url,
      downloads: a.download_count,
      platforms: platformsFromAssets([a.name]),
      sha256: sha256Of(a.digest),
    }));
    return { tag: r.tag_name, name: r.name || r.tag_name, body: r.body ?? "", publishedAt: r.published_at, assets };
  } catch {
    return null;
  }
}

/** Security advisories the project itself has published. null = GitHub could not be asked. */
export async function getAdvisories(owner: string, repo: string): Promise<RepoAdvisory[] | null> {
  try {
    return await gh<RepoAdvisory[]>(`/repos/${owner}/${repo}/security-advisories?state=published&per_page=20`, 86_400);
  } catch (e) {
    return e instanceof GhError && e.missing ? [] : null;
  }
}

export interface RepoAdvisory {
  ghsa_id: string;
  summary: string;
  severity: string | null;
  html_url: string;
  vulnerabilities: { patched_versions: string | null }[] | null;
}

/** How often GitHub has served the APKs of each release, newest release first. */
export async function getApkDownloads(owner: string, repo: string): Promise<{ tag: string; count: number }[]> {
  const list = await gh<{ tag_name: string; assets: { name: string; download_count: number }[] }[]>(`/repos/${owner}/${repo}/releases?per_page=30`, 600);
  return list.map((r) => ({ tag: r.tag_name, count: r.assets.reduce((n, a) => n + (/\.apk$/i.test(a.name) ? a.download_count : 0), 0) }));
}

const ICON_RULES: { re: RegExp; score: number }[] = [
  { re: /^fastlane\/metadata\/android\/[^/]+\/images\/icon\.(png|webp|jpe?g)$/i, score: 100 },
  { re: /(^|\/)ic_launcher-web\.png$/i, score: 98 },
  { re: /(^|\/)mipmap-xxxhdpi\/ic_launcher(_round)?\.(png|webp)$/i, score: 94 },
  { re: /(^|\/)mipmap-xxhdpi\/ic_launcher(_round)?\.(png|webp)$/i, score: 92 },
  { re: /(^|\/)(Square(310x310|150x150)Logo|StoreLogo)[\w.-]*\.png$/i, score: 88 },
  { re: /(^|\/)(app[-_]?icon|icon|logo)\.(svg|png)$/i, score: 80 },
  { re: /(^|\/)[\w-]*(icon|logo)[\w-]*\.(png|svg)$/i, score: 50 },
];
const ICON_SKIP = /(node_modules|(^|\/)(examples?|samples?|manual_tests?|legacy_project|demos?|testdata|fixtures?|test_apps|[\w-]*_tests?)\/|\/tests?\/|docs?\/|screenshot|_still|favicon|banner|badge|sprite|foreground|background|monochrome|notification|tray|\/dist\/|\/build\/|\.idea|vendor|third[-_]party|contrast|lockscreen|splash|wide|dark[-_]?mode)/i;

const BADGE = /(shields\.io|badge|travis-ci|circleci|codecov|coveralls|\/(actions|workflows)\/|dev\.azure|badgen|star-history|contrib\.rocks|visitor|hits\.|wakatime|sonarcloud|snyk|gitter|discord|opencollective|buymeacoffee|ko-fi|liberapay|crowdin|weblate|readthedocs|codacy|fossa|bestpractices|pypi|npmjs|crates\.io|docs\.rs|screenshot|screen[-_]?shot|demo|preview|capture|\.gif)/i;

/** First real image in the README (usually the project logo), skipping badges/screenshots. */
/** README text straight from raw.githubusercontent.com: these downloads do not count against the API rate limit. */
export async function fetchReadme(owner: string, repo: string): Promise<string> {
  const key = `raw:readme:${owner}/${repo}`.toLowerCase();
  const hit = cacheGet(key);
  if (hit && Date.now() - hit.at < 86_400_000) return hit.body;
  for (const file of ["README.md", "readme.md", "Readme.md", "README.markdown", "README"]) {
    try {
      const res = await fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${file}`, { cache: "no-store" });
      if (res.ok) {
        const body = (await res.text()).slice(0, 120_000);
        cacheSet(key, { at: Date.now(), body });
        return body;
      }
      if (res.status === 429) return hit?.body ?? "";
    } catch {
      return hit?.body ?? ""; // a failed request says nothing about the repo: do not remember it
    }
  }
  if (hit) return hit.body;
  cacheSet(key, { at: Date.now() - 82_800_000, body: "" }); // remember "no readme" for ~1h
  return "";
}

async function readmeImage(owner: string, repo: string): Promise<string | undefined> {
  const text = (await fetchReadme(owner, repo)).slice(0, 20_000);
  const re = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?[^)]*\)|<img[^>]+?src=["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    let url = (m[1] || m[2] || "").trim();
    if (!url || BADGE.test(url)) continue;
    const looksImage = /\.(png|jpe?g|svg|webp)(\?|#|$)/i.test(url) || /github\.com\/[^/]+\/[^/]+\/assets\/|githubusercontent\.com/i.test(url);
    if (!looksImage) continue;
    if (url.startsWith("//")) url = "https:" + url;
    const blob = url.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
    if (blob) url = `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}/${blob[3].replace(/\?.*$/, "")}`;
    if (!/^https?:/i.test(url)) url = `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${url.replace(/^\.?\/+/, "")}`;
    return url;
  }
  return undefined;
}

async function treeIcon(owner: string, repo: string): Promise<string | undefined> {
  try {
    const t = await gh<{ tree: { path: string; type: string; size?: number }[] }>(
      `/repos/${owner}/${repo}/git/trees/HEAD?recursive=1`,
      86_400,
    );
    let best: string | undefined;
    let bestScore = 0;
    for (const f of t.tree) {
      if (f.type !== "blob" || ICON_SKIP.test(f.path)) continue;
      const size = f.size ?? 0;
      if (size < 300 || size > 2_000_000) continue;
      const rule = ICON_RULES.find((r) => r.re.test(f.path));
      if (!rule) continue;
      let score = rule.score - (f.path.split("/").length - 1) * 3;
      if (/(-(can|dev|pre|int|universal|universaldev|canary|nightly|beta|insiders?)\b|canary|nightly|beta|insider|\/dev\/|\/debug\/)/i.test(f.path)) score -= 15; // prefer the stable build's icon
      if (/scale-(200|400)/i.test(f.path)) score += 3; // sharper
      if (score > bestScore && score >= 40) {
        bestScore = score;
        best = f.path;
      }
    }
    return best
      ? `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${best.split("/").map(encodeURIComponent).join("/")}`
      : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The app's own icon. Default: a dedicated icon file in the repo tree (API calls, cached on disk for 24h), then the README logo.
 * deep = false: README logo only, via raw.githubusercontent.com (zero API calls), for long lists.
 */
export async function getIcon(owner: string, repo: string, deep = true): Promise<string | undefined> {
  if (deep) return ((await treeIcon(owner, repo).catch(() => undefined)) ?? (await readmeImage(owner, repo)));
  return readmeImage(owner, repo);
}

/** Adds release downloads + icon to a repo that isn't in the catalog (used for live search results). */
export async function enrichApp(a: App): Promise<App> {
  const [rel, icon] = await Promise.all([getLatestRelease(a.owner, a.name), getIcon(a.owner, a.name)]);
  const downloads: Partial<Record<PlatformId, Download>> = {};
  if (rel) {
    for (const id of Object.keys(PLATFORMS) as PlatformId[]) {
      if (id === "web") continue;
      const asset = pickAsset(rel.assets, id);
      if (asset) downloads[id] = { url: asset.url, name: asset.name, size: asset.size, file: true };
    }
  }
  return { ...a, version: rel?.tag, icon, downloads: Object.keys(downloads).length ? downloads : undefined };
}

export async function getReleases(owner: string, repo: string, n = 20): Promise<Release[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const list = await gh<any[]>(`/repos/${owner}/${repo}/releases?per_page=${n}`);
  return list
    .filter((r) => !r.draft)
    .map((r) => ({
      tag: r.tag_name,
      name: r.name || r.tag_name,
      body: r.body ?? "",
      publishedAt: r.published_at ?? r.created_at,
      prerelease: !!r.prerelease,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      assets: (r.assets ?? []).map((a: any) => ({
        name: a.name,
        size: a.size,
        url: a.browser_download_url,
        downloads: a.download_count,
        platforms: platformsFromAssets([a.name]),
        sha256: sha256Of(a.digest),
      })),
    }));
}

export async function getSimilar(app: App): Promise<App[]> {
  const topic = app.topics.find((t) => !["hacktoberfest", "open-source", "opensource"].includes(t));
  if (!topic) return [];
  const list = await search(`topic:${topic} stars:>200 archived:false fork:false`, 8);
  return list.filter((a) => a.fullName !== app.fullName).slice(0, 4);
}

/** Never throws: pages render an empty/error state instead of failing. */
export async function safe<T>(p: Promise<T>, fallback: T): Promise<T> {
  try {
    return await p;
  } catch (e) {
    console.error(e);
    return fallback;
  }
}

export interface InstallCmd { manager: string; cmd: string }

const MANAGERS: [string, RegExp][] = [
  ["npm", /^(npm|npx|pnpm|yarn|bun|bunx)\s+(i|install|add|create|dlx|exec|run|-g)?\s*\S/],
  ["pip", /^(pip3?|pipx|uv(x| tool| pip)?|python3? -m pip)\s+\S*(install|tool|run)?\s*\S/],
  ["cargo", /^cargo\s+(install|binstall|add)\s+\S/],
  ["go", /^go\s+(install|get)\s+\S/],
  ["brew", /^brew\s+(install|tap)\s+\S/],
  ["gem", /^gem\s+install\s+\S/],
  ["composer", /^composer\s+(global\s+)?(require|create-project)\s+\S/],
  ["dotnet", /^dotnet\s+tool\s+install\s+\S/],
  ["docker", /^docker\s+(pull|run|compose up)\s+\S/],
  ["winget", /^(winget|choco|scoop)\s+install\s+\S/],
  ["linux", /^(sudo\s+)?(apt(-get)?|snap|flatpak|dnf|pacman|yay|nix-env|nix profile)\s+(-S\s+|install\s+)\S/],
  ["shell", /^curl\s[^|]*\|\s*(sudo\s+)?(ba|z)?sh/],
];

/** Install commands people copy from the README (npm, pip, cargo, brew, docker…). Max 6, one per manager first. */
export async function getInstallCommands(owner: string, repo: string): Promise<InstallCmd[]> {
  try {
    const md = await fetchReadme(owner, repo);
    if (!md) return [];
    const out: InstallCmd[] = [];
    const seen = new Set<string>();
    for (const block of md.matchAll(/```[\w-]*\n([\s\S]*?)```/g)) {
      for (const raw of block[1].split("\n")) {
        const cmd = raw.replace(/^\s*[$>%]\s*/, "").trim();
        if (cmd.length < 6 || cmd.length > 160 || cmd.startsWith("#") || seen.has(cmd)) continue;
        const m = MANAGERS.find(([, re]) => re.test(cmd));
        if (!m || !/install|add|create|setup|npx|dlx|pull|run|tap|require|\|/.test(cmd)) continue;
        // only commands that name THIS project: drops dev-setup lines like `npx expo prebuild` or `docker compose up`
        const flat = (x: string) => x.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (!flat(cmd).includes(flat(repo)) && !flat(cmd).includes(flat(owner))) continue;
        // `npm install`, `npm run dev`, `yarn` etc. set up a checkout of the project; they don't install a package
        if (m[0] === "npm" && (/^(npm|pnpm|yarn|bun)\s+(i|install|add|ci)?\s*$/.test(cmd) || /^(npm|pnpm|yarn|bun)\s+(run|start|dev|build|test)\b/.test(cmd) || /^(npm|pnpm|yarn|bun)\s+(i|install)\s+-[-\w]*\s*$/.test(cmd))) continue;
        if (m[0] === "pip" && /\s-r\s|requirements|\s-e\s+\./.test(cmd)) continue;
        seen.add(cmd);
        out.push({ manager: m[0], cmd });
      }
    }
    // keep variety: first command per manager, then fill
    const first = new Map<string, InstallCmd>();
    for (const c of out) if (!first.has(c.manager)) first.set(c.manager, c);
    const rest = out.filter((c) => !first.has(c.manager) || first.get(c.manager) !== c);
    return [...first.values(), ...rest].slice(0, 6);
  } catch {
    return [];
  }
}

/** HTTP status of a Play listing, or 0 if Play can't be reached. */
const playStatus = (id: string) =>
  fetch(playUrl(id), { method: "HEAD", next: { revalidate: 86_400 }, signal: AbortSignal.timeout(3000) }).then((r) => r.status, () => 0);

/** The package name declared in the repo's own build files (via raw.githubusercontent.com: no API calls). */
async function declaredPackage(owner: string, repo: string): Promise<string | undefined> {
  const key = `raw:package:${owner}/${repo}`.toLowerCase();
  const hit = cacheGet(key);
  if (hit && Date.now() - hit.at < 86_400_000) return hit.body || undefined;
  const ids = await Promise.all(CONFIG_FILES.map((file) =>
    fetch(`https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${file}`, { cache: "no-store" })
      .then(async (r) => (r.ok ? configPackage(await r.text(), owner, repo) : undefined), () => undefined),
  ));
  const id = ids.find(Boolean);
  cacheSet(key, { at: Date.now(), body: id ?? "" });
  return id;
}

/**
 * The package name of the app's Google Play listing: from the README's link, else (for apps that release an APK)
 * from the build files.
 */
export async function getPlayPackage(owner: string, repo: string, hasApk: boolean): Promise<string | undefined> {
  const linked = playPackage(await fetchReadme(owner, repo), owner, repo);
  // READMEs keep links to listings Google has removed; hide those. If Play can't be reached, trust the README.
  if (linked && (await playStatus(linked)) !== 404) return linked;
  if (!hasApk) return undefined;
  const declared = await declaredPackage(owner, repo);
  // a package name alone doesn't mean the app is published, so the listing has to answer
  return declared && (await playStatus(declared)) === 200 ? declared : undefined;
}

const NOT_SHOT = /(shields\.io|badge|travis-ci|circleci|codecov|coveralls|\/(actions|workflows)\/|badgen|star-history|contrib\.rocks|visitor|hits\.|wakatime|sonarcloud|snyk|gitter|discord|opencollective|buymeacoffee|ko-fi|liberapay|crowdin|weblate|readthedocs|codacy|fossa|bestpractices|pypi|npmjs|crates\.io|docs\.rs|sponsor|avatar|emoji|logo|icon|banner|favicon|contributors|stargazers|google-play|play-badge|app-?store-badge|download-on|get-it-on|f-droid|apple-badge|qr)/i;
const SHOT = /(screen[-_ ]?shot|screen|preview|demo|capture|mockup|gallery|showcase|ui[-_/]|interface|app[-_]|phone|mobile|desktop|dark|light|home|detail)/i;

/**
 * Screenshots from the README (via raw.githubusercontent.com: no API calls).
 * Images whose URL or alt text says screenshot/preview/demo come first; badges, logos and store buttons are skipped.
 */
export async function getScreenshots(owner: string, repo: string, exclude?: string, max = 8): Promise<string[]> {
  const md = (await fetchReadme(owner, repo)).slice(0, 60_000);
  const re = /!\[([^\]]*)\]\(\s*<?([^)\s>]+)>?[^)]*\)|<img[^>]*?\ssrc=["']([^"']+)["'][^>]*?>/gi;
  const picked: { url: string; score: number }[] = [];
  const seen = new Set<string>();
  let m: RegExpExecArray | null;
  while ((m = re.exec(md))) {
    let url = (m[2] || m[3] || "").trim();
    const alt = (m[1] || (m[0].match(/alt=["']([^"']*)["']/i)?.[1] ?? "")).trim();
    if (!url || /^data:/i.test(url)) continue;
    if (url.startsWith("//")) url = "https:" + url;
    const blob = url.match(/^https:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/(.+)$/i);
    if (blob) url = `https://raw.githubusercontent.com/${blob[1]}/${blob[2]}/${blob[3].replace(/\?.*$/, "")}`;
    if (!/^https?:/i.test(url)) url = `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${url.replace(/^\.?\/+/, "")}`;
    const isImage = /\.(png|jpe?g|webp|gif|avif)(\?|#|$)/i.test(url) || /github\.com\/user-attachments\/assets\/|github\.com\/[^/]+\/[^/]+\/assets\/|private-user-images|user-images\.githubusercontent\.com/i.test(url);
    if (!isImage || /\.svg(\?|$)/i.test(url)) continue; // svgs are nearly always badges/diagrams
    if (NOT_SHOT.test(url) || NOT_SHOT.test(alt)) continue;
    if (url === exclude || seen.has(url)) continue;
    seen.add(url);
    picked.push({ url, score: SHOT.test(url) || SHOT.test(alt) ? 2 : 1 });
  }
  const strong = picked.filter((p) => p.score === 2);
  const list = strong.length >= 2 ? strong : picked;
  return list.slice(0, max).map((p) => p.url);
}

/** A page of GitHub search results for a set of topics, merged and sorted by stars (used by category pages). */
export async function discoverTopicsPage(topics: string[], minStars: number, page: number, perPage = 30, words = ""): Promise<{ apps: App[]; end: boolean }> {
  const lists = await Promise.all(
    topics.map((t) => search(`${words} topic:${t} stars:>${minStars} archived:false fork:false`.trim(), perPage, page)),
  );
  const seen = new Set<string>();
  const apps = lists.flat().filter((a) => (seen.has(a.fullName) ? false : seen.add(a.fullName))).sort((a, b) => b.stars - a.stars);
  return { apps, end: lists.every((l) => l.length < perPage * 0.5) || page * perPage >= 1000 };
}

/** One more page of GitHub search results for a platform (used by "Load more" once the catalog runs out). */
export async function discoverPage(id: PlatformId, page: number): Promise<{ apps: App[]; end: boolean }> {
  const p = PLATFORMS[id];
  const lists = await Promise.all(
    p.topics.map((t) => search(`topic:${t} stars:>${p.minStars} archived:false fork:false`, 100, page + 2).catch(() => [] as App[])),
  );
  const seen = new Set<string>();
  const apps = lists.flat().filter((a) => (seen.has(a.fullName) ? false : seen.add(a.fullName))).sort((a, b) => b.stars - a.stars);
  return { apps, end: apps.length === 0 || page >= 8 }; // GitHub search stops at 1000 results per topic
}
