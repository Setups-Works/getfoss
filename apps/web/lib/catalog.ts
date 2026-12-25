import raw from "@/data/catalog.json";
import type { App } from "./github";
import type { PlatformId } from "./platforms";
import { autoCategories, isCategory, type CategoryId } from "./categories";
import { runtime } from "./admin/runtime";

interface Catalog { generatedAt: string; apps: App[] }
const catalog = raw as unknown as Catalog;

export const catalogReady = catalog.apps.length > 0;
export const catalogDate = catalog.generatedAt;

const lc = (x: string) => x.toLowerCase();

/** Every app the admin panel can manage: the daily catalog plus manually added apps (no filtering). */
export function catalogEverything(): App[] {
  const { extras } = runtime();
  const seen = new Set(catalog.apps.map((a) => lc(a.fullName)));
  return [...catalog.apps, ...extras.filter((e) => !seen.has(lc(e.fullName)))];
}

const daily = new Set(catalog.apps.map((a) => lc(a.fullName)));
/** In the catalog the daily job rebuilds. Manually added apps are not: their stored version stays as it was when added. */
export const isDaily = (fullName: string) => daily.has(lc(fullName));

export function isBlocked(fullName: string): boolean {
  const { o } = runtime();
  const owner = lc(fullName.split("/")[0] ?? "");
  return o.blockedRepos.some((r) => lc(r) === lc(fullName)) || o.blockedOwners.some((x) => lc(x) === owner);
}

/** The malware scan flagged a file nobody has cleared yet: the app stays listed but offers no downloads. */
export function isHeld(fullName: string): boolean {
  const { o, flagged } = runtime();
  return !!flagged[lc(fullName)]?.files.some((f) => !o.allowedFiles.includes(f.sha256));
}

export function isHidden(fullName: string): boolean {
  return runtime().o.hidden.some((h) => lc(h) === lc(fullName));
}

export function isFeatured(fullName: string): boolean {
  return runtime().o.featured.some((f) => lc(f) === lc(fullName));
}

const today = () => new Date().toISOString().slice(0, 10);

/** Sponsorships running today. */
export function activeSponsors() {
  const t = today();
  return runtime().o.sponsors.filter((s) => s.start <= t && t <= s.end);
}
export const isSponsored = (fullName: string) => activeSponsors().some((s) => lc(s.repo) === lc(fullName));

/** The admin's chosen categories for an app, if any were set. */
export function categoryOverride(fullName: string): CategoryId[] | undefined {
  const c = runtime().o.categories?.[fullName]?.filter(isCategory);
  return c?.length ? c : undefined;
}

/** An app's categories: the admin's choice, else the automatic guess from topics and description. */
export function categoriesOf(a: Pick<App, "fullName" | "topics" | "description">): CategoryId[] {
  return categoryOverride(a.fullName) ?? autoCategories(a);
}

/** What visitors see: hidden and blocked apps removed, admin description overrides applied, categories attached. */
function visible(): App[] {
  const { o } = runtime();
  const hidden = new Set(o.hidden.map(lc));
  const out: App[] = [];
  for (const a of catalogEverything()) {
    if (hidden.has(lc(a.fullName)) || isBlocked(a.fullName)) continue;
    const d = o.descriptions[a.fullName];
    const app = d ? { ...a, description: d } : a;
    out.push({ ...app, categories: categoriesOf(app) });
  }
  return out;
}

export const catalogAll = visible;

/** Shown as Editor's picks after the admin's own choices, to fill the row. Each has a write-up in lib/writeups.ts. */
const EDITOR_PICKS = ["immich-app/immich", "rustdesk/rustdesk", "microsoft/PowerToys", "usememos/memos", "louislam/uptime-kuma", "Genymobile/scrcpy", "siyuan-note/siyuan", "marktext/marktext"];

/** Fewest stars an app needs to be promoted as a pick. */
export const PICK_MIN_STARS = 100;
/** Good enough to promote: a license, a release and some use. Other featured apps stay listed, but in their normal place. */
export const pickReady = (a: App) => !!a.license && !!a.version && a.stars >= PICK_MIN_STARS;

/** Editor's picks: the admin's choices that are ready, in their order, then the standing picks. */
export function catalogFeatured(n = 8): App[] {
  const v = visible();
  const names = [...new Set([...runtime().o.featured, ...EDITOR_PICKS].map(lc))];
  return names.map((f) => v.find((a) => lc(a.fullName) === f)).filter((a): a is App => !!a && pickReady(a)).slice(0, n);
}

/** Apps with an active paid placement (labelled Sponsored). */
export function catalogSponsored(n = 4): App[] {
  const v = visible();
  return activeSponsors()
    .map((s) => v.find((a) => lc(a.fullName) === lc(s.repo)))
    .filter((a): a is App => !!a)
    .slice(0, n)
    .map((a) => ({ ...a, sponsored: true }));
}

/** Top apps for a platform, each carrying that platform's direct download. */
export function catalogPlatform(id: PlatformId, n: number): App[] {
  const feat = runtime().o.featured.map(lc);
  const spon = activeSponsors().map((s) => lc(s.repo));
  const list = visible().filter((a) => a.downloads?.[id]);
  // paid placements first (labelled), then the admin's featured apps, then by stars (the catalog is already sorted by stars)
  const rank = (a: App) => (spon.includes(lc(a.fullName)) ? 0 : feat.includes(lc(a.fullName)) && pickReady(a) ? 1 : 2);
  const ordered = [...list].sort((a, b) => rank(a) - rank(b));
  return ordered
    .slice(0, n)
    .map((a) => ({ ...a, download: a.downloads![id], ...(rank(a) === 0 ? { sponsored: true } : {}) }));
}

export function catalogSearch(q: string, n = 48, platform?: PlatformId): App[] {
  const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!terms.length) return [];
  const scored: { a: App; s: number }[] = [];
  for (const a of visible()) {
    if (platform && !a.downloads?.[platform]) continue;
    const name = a.name.toLowerCase();
    const desc = a.description.toLowerCase();
    let s = 0;
    for (const t of terms) {
      if (name === t) s += 100;
      else if (name.includes(t)) s += 40;
      else if (a.topics.some((x) => x === t)) s += 25;
      else if (a.topics.some((x) => x.includes(t))) s += 10;
      else if (desc.includes(t)) s += 8;
      else { s = 0; break; } // every term must match somewhere
    }
    if (s > 0) scored.push({ a, s: s + Math.log10(a.stars + 1) });
  }
  return scored
    .sort((x, y) => y.s - x.s)
    .slice(0, n)
    .map(({ a }) => ({ ...a, download: platform ? a.downloads?.[platform] : a.downloads ? Object.values(a.downloads)[0] : undefined }));
}

export function catalogHas(fullName: string): boolean {
  const n = fullName.toLowerCase();
  return visible().some((a) => a.fullName.toLowerCase() === n);
}

export function catalogGet(fullName: string): App | undefined {
  const n = fullName.toLowerCase();
  return visible().find((a) => a.fullName.toLowerCase() === n);
}

/** Apps in a category, ranked like platform pages: sponsored, then featured, then by stars. */
export function catalogCategory(id: CategoryId, n = 2000, platform?: PlatformId): App[] {
  const feat = runtime().o.featured.map(lc);
  const spon = activeSponsors().map((s) => lc(s.repo));
  const rank = (a: App) => (spon.includes(lc(a.fullName)) ? 0 : feat.includes(lc(a.fullName)) && pickReady(a) ? 1 : 2);
  return visible()
    .filter((a) => a.categories?.includes(id) && (!platform || a.downloads?.[platform]))
    .sort((a, b) => rank(a) - rank(b))
    .slice(0, n)
    .map((a) => ({
      ...a,
      download: platform ? a.downloads?.[platform] : a.downloads ? Object.values(a.downloads)[0] : undefined,
      ...(rank(a) === 0 ? { sponsored: true } : {}),
    }));
}

/** How many visible apps are in each category. */
export function catalogCategoryCounts(): Record<CategoryId, number> {
  const out = {} as Record<CategoryId, number>;
  for (const a of visible()) for (const c of a.categories ?? []) out[c] = (out[c] ?? 0) + 1;
  return out;
}

export function catalogCount(id: PlatformId): number {
  return visible().filter((a) => a.downloads?.[id]).length;
}

export function catalogByOwner(login: string): App[] {
  const l = login.toLowerCase();
  return visible().filter((a) => a.owner.toLowerCase() === l);
}

/** Owners in the catalog whose name matches, with how many of their apps are listed. */
export function catalogOwners(q: string, n = 12): { login: string; avatar: string; apps: number }[] {
  const t = q.toLowerCase().trim();
  if (!t) return [];
  const m = new Map<string, { login: string; avatar: string; apps: number }>();
  for (const a of visible()) {
    if (!a.owner.toLowerCase().includes(t)) continue;
    const e = m.get(a.owner) ?? { login: a.owner, avatar: a.avatar, apps: 0 };
    e.apps++;
    m.set(a.owner, e);
  }
  return [...m.values()].sort((x, y) => y.apps - x.apps).slice(0, n);
}

const GENERIC = new Set(["android", "ios", "windows", "linux", "macos", "mac", "web", "app", "hacktoberfest", "open-source", "opensource", "android-app", "ios-app", "self-hosted"]);

/** Real, installable apps from the catalog that resemble `app`: shared topics first, then same platforms. */
export function catalogSimilar(app: App, n = 4): App[] {
  const mine = new Set(app.topics.filter((t) => !GENERIC.has(t)));
  const myPlats = new Set(Object.keys(app.downloads ?? {}));
  const myCats = new Set<CategoryId>(categoriesOf(app).filter((c) => c !== "other"));
  return visible()
    .filter((a) => a.fullName !== app.fullName)
    .map((a) => {
      const topics = a.topics.filter((t) => mine.has(t)).length;
      const plats = Object.keys(a.downloads ?? {}).filter((p) => myPlats.has(p)).length;
      const cats = (a.categories ?? []).filter((c) => myCats.has(c)).length;
      return { a, s: topics * 10 + cats * 4 + (topics ? plats * 2 : 0) + Math.log10(a.stars + 1) * 0.5 };
    })
    .filter((x) => x.s >= 10)
    .sort((x, y) => y.s - x.s)
    .slice(0, n)
    .map((x) => x.a);
}


export function catalogOwnerList(): { login: string; apps: number; avatar: string }[] {
  const m = new Map<string, { login: string; apps: number; avatar: string }>();
  for (const a of visible()) {
    const e = m.get(a.owner) ?? { login: a.owner, apps: 0, avatar: a.avatar };
    e.apps++;
    m.set(a.owner, e);
  }
  return [...m.values()];
}
