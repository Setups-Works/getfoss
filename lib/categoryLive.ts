import type { App } from "./github";
import { discoverTopicsPage } from "./github";
import { reposBatch } from "./graphql";
import { catalogCategory, isBlocked } from "./catalog";
import { autoCategories, CATEGORIES, DISCOVER_MIN_STARS, type CategoryId } from "./categories";
import type { PlatformId } from "./platforms";

const SELF_HOSTED = /^(self-hosted|selfhosted|self-hosting|webapp|web-app|homelab)$/;
const MAX_PAGE = 10;

/**
 * Apps for a category found live on GitHub (page by page), beyond what the catalog already lists.
 * Each result has an installable release, or is a self-hosted / web app (then it links to its site).
 * Throws when GitHub is unavailable (rate limit) so callers can say so.
 */
export async function liveCategory(id: CategoryId, page: number, platform?: PlatformId): Promise<{ apps: App[]; end: boolean }> {
  const topics = CATEGORIES[id].discover;
  if (!topics?.length || page > MAX_PAGE) return { apps: [], end: true };
  const known = new Set(catalogCategory(id, 10_000).map((a) => a.fullName.toLowerCase()));
  const { apps: found, end } = await discoverTopicsPage(topics, DISCOVER_MIN_STARS, page);
  const fresh = found.filter((a) => !known.has(a.fullName.toLowerCase()) && !isBlocked(a.fullName));
  const batch = await reposBatch(fresh.map((a) => a.fullName));
  const apps = fresh.flatMap((a): App[] => {
    const app = batch.get(a.fullName.toLowerCase())?.app ?? a;
    const web = app.topics.some((t) => SELF_HOSTED.test(t));
    const dl = platform && platform !== "web" ? app.downloads?.[platform] : app.downloads ? Object.values(app.downloads)[0] : undefined;
    if (platform === "web" ? !web : platform ? !dl : !dl && !web) return [];
    const categories = [...new Set<CategoryId>([id, ...autoCategories(app).filter((c) => c !== "other")])].slice(0, 2);
    return [{ ...app, categories, download: dl ?? { url: app.homepage || app.url, name: app.homepage ? "Website" : "Source", size: 0, file: false } }];
  });
  return { apps, end: end || page >= MAX_PAGE };
}
