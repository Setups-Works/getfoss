import { catalogAll } from "./catalog";
import type { App } from "./github";
/** Sidebar collections that are not a platform: matched by GitHub topic, since most have no installer. */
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

const fromCatalog = (topics: string[]) =>
  catalogAll().filter((a) => a.topics.some((t) => topics.includes(t))).sort((a, b) => b.stars - a.stars);

/** Catalog apps under the collection's topics. */
export async function loadCollection(id: CollectionId): Promise<App[]> {
  return fromCatalog(COLLECTIONS[id].topics);
}

/** The search page's "Command line" and "AI skills" filters. */
export async function searchCollection(id: CollectionId, words: string): Promise<App[]> {
  const q = words.toLowerCase();
  return fromCatalog(COLLECTIONS[id].topics).filter((a) => `${a.fullName} ${a.description}`.toLowerCase().includes(q));
}
