import { catalogAll, catalogGet, isBlocked, isHidden } from "./catalog";
import { cacheGet, cacheSet } from "./diskcache";
import { discoverTopicsPage, getIcon, pmap, type App } from "./github";
import { reposBatch } from "./graphql";

/** Sidebar collections that are not a platform: found by GitHub topic, since most have no installer. */
export const COLLECTIONS = {
  "command-line": {
    path: "/command-line",
    title: "Command-line tools",
    description: "Popular open-source command-line and terminal tools, with the commands to install them.",
    topics: ["cli", "command-line", "tui"],
    minStars: 3000,
  },
  "agent-skills": {
    path: "/agent-skills",
    title: "Skills for AI agents",
    description: "Open-source skills for AI coding agents such as Claude Code and Codex: reusable instructions and scripts you add to your agent.",
    topics: ["agent-skills", "claude-skills", "claude-code-skills", "codex-skills"],
    minStars: 500,
  },
};
export type CollectionId = keyof typeof COLLECTIONS;

const allowed = (a: App) => !isBlocked(a.fullName) && !isHidden(a.fullName);

/** The same icon the app's own page shows. Lookups stop at `until`; the next visit picks up the rest. */
async function icon(a: App, until: number): Promise<string | undefined> {
  const known = catalogGet(a.fullName)?.icon;
  if (known) return known;
  const key = `icon:${a.fullName}`.toLowerCase();
  const hit = cacheGet(key);
  if (hit && Date.now() - hit.at < 86_400_000) return hit.body;
  if (Date.now() > until) return undefined;
  const url = await getIcon(a.owner, a.name).catch(() => undefined);
  // only finds are saved: "nothing" can also mean the request failed
  if (url) cacheSet(key, { at: Date.now(), body: url });
  return url;
}

/** Licensed repos under any of the topics, most-starred first, with version, downloads and icon. */
async function find(topics: string[], minStars: number, n: number, words = ""): Promise<App[]> {
  // one search per topic: GitHub allows few searches a minute, and one refusal must not lose the others
  const lists = await Promise.all(
    topics.map((t) => discoverTopicsPage([t], minStars, 1, 60, words).then((r) => r.apps).catch(() => null)),
  );
  if (lists.every((l) => l === null)) throw new Error("GitHub search unavailable");
  const seen = new Set<string>();
  const found = lists
    .flatMap((l) => l ?? [])
    .filter((a) => allowed(a) && !seen.has(a.fullName) && !!seen.add(a.fullName))
    .sort((a, b) => b.stars - a.stars)
    .slice(0, n);
  // one GraphQL call per 40 repos adds versions and downloads; without a token the search results do
  const batch = await reposBatch(found.map((a) => a.fullName));
  const until = Date.now() + 5000;
  return pmap(found, 8, async (a) => ({ ...(batch.get(a.fullName.toLowerCase())?.app ?? a), icon: await icon(a, until) }));
}

const fromCatalog = (topics: string[]) =>
  catalogAll().filter((a) => a.topics.some((t) => topics.includes(t))).sort((a, b) => b.stars - a.stars);

/** Falls back to matching catalog apps when GitHub is unavailable. */
export async function loadCollection(id: CollectionId): Promise<App[]> {
  const { topics, minStars } = COLLECTIONS[id];
  return find(topics, minStars, 120).catch(() => fromCatalog(topics));
}

/** The search page's "Command line" and "AI skills" filters. Fewer stars needed than on the collection pages. */
export async function searchCollection(id: CollectionId, words: string): Promise<App[]> {
  const { topics } = COLLECTIONS[id];
  const q = words.toLowerCase();
  return find(topics, 20, 48, words).catch(() =>
    fromCatalog(topics).filter((a) => `${a.fullName} ${a.description}`.toLowerCase().includes(q)),
  );
}
