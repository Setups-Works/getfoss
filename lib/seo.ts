import { SITE } from "./site";
import { PLATFORMS, type PlatformId } from "./platforms";
import type { App, Release } from "./github";

export const abs = (path = "/") => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;

type Json = Record<string, unknown>;

export const ORG_ID = `${SITE.url}/#organization`;
export const SITE_ID = `${SITE.url}/#website`;

export function siteSchema(): Json {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: SITE.name,
        url: SITE.url,
        logo: abs("/icon.svg"),
        description: SITE.tagline,
        ...(SITE.repo ? { sameAs: [SITE.repo] } : {}),
      },
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        url: SITE.url,
        name: SITE.name,
        description: SITE.tagline,
        inLanguage: "en",
        publisher: { "@id": ORG_ID },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
    ],
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]): Json {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: abs(it.path) })),
  };
}

export function itemListSchema(name: string, apps: App[], path: string): Json {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    url: abs(path),
    isPartOf: { "@id": SITE_ID },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: apps.length,
      itemListElement: apps.slice(0, 50).map((a, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: abs(`/app/${a.owner}/${a.name}`),
        name: a.name,
      })),
    },
  };
}

const OS: Record<PlatformId, string> = { android: "Android", ios: "iOS", windows: "Windows", macos: "macOS", linux: "Linux", web: "Web" };
const CATEGORY: Record<PlatformId, string> = {
  android: "MobileApplication",
  ios: "MobileApplication",
  windows: "DesktopEnhancementApplication",
  macos: "DesktopEnhancementApplication",
  linux: "DesktopEnhancementApplication",
  web: "WebApplication",
};

export function appSchema(app: App, opts: { platforms: PlatformId[]; release: Release | null; icon?: string; downloadUrl?: string }): Json {
  const plats = opts.platforms.length ? opts.platforms : (["web"] as PlatformId[]);
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${abs(`/app/${app.owner}/${app.name}`)}#app`,
    name: app.name,
    url: abs(`/app/${app.owner}/${app.name}`),
    description: app.description || `${app.name}, an open-source app.`,
    applicationCategory: CATEGORY[plats[0]],
    operatingSystem: plats.map((p) => OS[p]).join(", "),
    ...(opts.release ? { softwareVersion: opts.release.tag, datePublished: opts.release.publishedAt } : {}),
    dateModified: app.pushedAt,
    ...(opts.icon ? { image: opts.icon, screenshot: opts.icon } : {}),
    ...(opts.downloadUrl ? { downloadUrl: opts.downloadUrl } : {}),
    license: app.license ? `https://spdx.org/licenses/${app.license}.html` : undefined,
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: 0, priceCurrency: "USD", availability: "https://schema.org/InStock" },
    codeRepository: app.url,
    programmingLanguage: app.language || undefined,
    keywords: app.topics.join(", ") || undefined,
    author: { "@type": "Person", name: app.owner, url: abs(`/developer/${app.owner}`) },
    publisher: { "@id": ORG_ID },
    interactionStatistic: { "@type": "InteractionCounter", interactionType: "https://schema.org/LikeAction", userInteractionCount: app.stars },
    sameAs: [app.url, ...(app.homepage ? [app.homepage] : [])],
  };
}

export function platformList(app: App): PlatformId[] {
  return (Object.keys(app.downloads ?? {}) as PlatformId[]).filter((p) => PLATFORMS[p]);
}

/** One-line description that includes the primary keywords. */
export function appDescription(app: App, plats: PlatformId[]): string {
  const where = plats.length ? ` for ${plats.map((p) => PLATFORMS[p].label).join(", ")}` : "";
  const base = app.description ? `${app.description.replace(/\s+/g, " ").trim()} ` : "";
  return `${base}Download ${app.name}${where}: free, open-source (${app.license || "public repository"}). ★ ${app.stars.toLocaleString("en")} on GitHub.`.slice(0, 300);
}
