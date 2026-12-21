import { SITE } from "./site";
import { PLATFORMS, type PlatformId } from "./platforms";
import type { App, Release } from "./github";

export const abs = (path = "/") => `${SITE.url}${path.startsWith("/") ? path : `/${path}`}`;

type Json = Record<string, unknown>;

export const ORG_ID = `${SITE.url}/#organization`;
export const SITE_ID = `${SITE.url}/#website`;

/** Main navigation: also published as SiteNavigationElement so search engines can pick sitelinks. */
export const NAV_LINKS: { name: string; path: string; description: string }[] = [
  { name: "Android apps", path: "/platform/android", description: "Open-source Android apps with direct APK downloads" },
  { name: "iOS apps", path: "/platform/ios", description: "Open-source iOS apps and IPA downloads" },
  { name: "Windows apps", path: "/platform/windows", description: "Free open-source Windows apps and installers" },
  { name: "macOS apps", path: "/platform/macos", description: "Free open-source macOS apps (.dmg, .pkg)" },
  { name: "Linux apps", path: "/platform/linux", description: "Open-source Linux apps: AppImage, deb, rpm, Flatpak, Snap" },
  { name: "Web & self-hosted apps", path: "/platform/web", description: "Self-hosted and web apps, open-source alternatives to SaaS" },
  { name: "Categories", path: "/categories", description: "Browse open-source apps by category and platform" },
  { name: "Guides", path: "/guides", description: "How to install, verify and choose open-source apps" },
  { name: "Submit your app", path: "/submit", description: "Check and request a listing for your open-source app" },
  { name: "About GetFoss", path: "/about", description: "How GetFoss finds and lists open-source apps" },
];

export function siteSchema(): Json {
  const GH_ORG = "https://github.com/Setups-Works";
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORG_ID,
        name: SITE.name,
        alternateName: ["GetFoss", "Get Foss", "GetFoss.space"],
        url: SITE.url,
        logo: { "@type": "ImageObject", url: abs("/icon.svg"), width: 512, height: 512 },
        description: SITE.tagline,
        // the same IDs setups.works uses, so search engines join the two sites into one entity
        founder: {
          "@type": "Person", "@id": "https://setups.works/#founder", name: "Nitheesh Rajendran", url: "https://setups.works/about/nitheesh-rajendran",
          sameAs: ["https://github.com/nitheeshdr", "https://www.linkedin.com/in/nitheeshdr/", "https://www.wikidata.org/wiki/Q140500455"],
        },
        parentOrganization: {
          "@type": "Organization", "@id": "https://setups.works/#organization", name: "Setups Works", url: "https://setups.works",
          sameAs: [GH_ORG, "https://www.wikidata.org/wiki/Q140500419"],
        },
        sameAs: [GH_ORG, "https://setups.works/products/getfoss", ...(SITE.repo ? [SITE.repo] : [])],
      },
      {
        "@type": "WebSite",
        "@id": SITE_ID,
        url: SITE.url,
        name: SITE.name,
        alternateName: "GetFoss: the open-source app store",
        description: SITE.tagline,
        inLanguage: "en",
        publisher: { "@id": ORG_ID },
        potentialAction: {
          "@type": "SearchAction",
          target: { "@type": "EntryPoint", urlTemplate: `${SITE.url}/search?q={search_term_string}` },
          "query-input": "required name=search_term_string",
        },
      },
      {
        "@type": "ItemList",
        "@id": `${SITE.url}/#navigation`,
        name: "Main navigation",
        itemListElement: NAV_LINKS.map((n, i) => ({
          "@type": "SiteNavigationElement",
          position: i + 1,
          name: n.name,
          description: n.description,
          url: abs(n.path),
        })),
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
    ...(opts.release ? { softwareVersion: opts.release.tag, datePublished: opts.release.publishedAt || undefined } : {}),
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
