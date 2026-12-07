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
  if (hit && Date.now() - hit.at < 86_400_000) return hit.body || undefined;
  if (Date.now() > until) return undefined;
  const url = await getIcon(a.owner, a.name).catch(() => undefined);
  // "no icon" is retried after an hour, in case GitHub just failed to answer
  cacheSet(key, { at: Date.now() - (url ? 0 : 82_800_000), body: url ?? "" });
  return url;
}

/** Most-starred first. Falls back to matching catalog apps when GitHub is unavailable. */
export async function loadCollection(id: CollectionId): Promise<App[]> {
  const { topics, minStars } = COLLECTIONS[id];
  try {
    const { apps } = await discoverTopicsPage(topics, minStars, 1, 60);
    const found = apps.filter(allowed).slice(0, 120);
    // one GraphQL call per 40 repos adds versions and downloads; without a token the search results do
    const batch = await reposBatch(found.map((a) => a.fullName));
    const until = Date.now() + 8000;
    return await pmap(found, 8, async (a) => ({ ...(batch.get(a.fullName.toLowerCase())?.app ?? a), icon: await icon(a, until) }));
  } catch {
    return catalogAll().filter((a) => a.topics.some((t) => topics.includes(t))).sort((a, b) => b.stars - a.stars);
  }
}
