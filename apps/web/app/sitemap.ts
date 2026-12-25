import { ensureRuntime } from "@/lib/admin/runtime";
import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { catalogAll, catalogDate, catalogOwnerList } from "@/lib/catalog";
import { PLATFORM_ORDER } from "@/lib/platforms";
import { CATEGORY_ORDER } from "@/lib/categories";
import { GUIDES } from "@/lib/guides";
import { writeupOf } from "@/lib/writeups";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await ensureRuntime();
  const built = new Date(catalogDate || Date.now());
  const u = (p: string) => `${SITE.url}${p}`;
  return [
    { url: u("/"), lastModified: built, changeFrequency: "daily", priority: 1 },
    ...PLATFORM_ORDER.map((id) => ({ url: u(`/platform/${id}`), lastModified: built, changeFrequency: "daily" as const, priority: 0.9 })),
    ...CATEGORY_ORDER.map((id) => ({ url: u(`/category/${id}`), lastModified: built, changeFrequency: "daily" as const, priority: 0.8 })),
    ...["/command-line", "/agent-skills"].map((p) => ({ url: u(p), lastModified: built, changeFrequency: "daily" as const, priority: 0.8 })),
    { url: u("/categories"), lastModified: built, changeFrequency: "weekly", priority: 0.7 },
    { url: u("/get-app"), changeFrequency: "weekly", priority: 0.6 },
    { url: u("/submit"), changeFrequency: "monthly", priority: 0.5 },
    { url: u("/guides"), changeFrequency: "weekly", priority: 0.7 },
    ...GUIDES.map((g) => ({ url: u(`/guides/${g.slug}`), lastModified: new Date(g.updated), changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: u("/sponsor"), changeFrequency: "monthly", priority: 0.4 },
    { url: u("/about"), changeFrequency: "monthly", priority: 0.4 },
    { url: u("/contact"), changeFrequency: "yearly", priority: 0.3 },
    { url: u("/refund"), changeFrequency: "yearly", priority: 0.2 },
    { url: u("/terms"), changeFrequency: "yearly", priority: 0.2 },
    { url: u("/privacy"), changeFrequency: "yearly", priority: 0.2 },
    // the same rule as the app page's robots tag: only apps with our own write-up
    ...catalogAll()
      .filter((a) => writeupOf(a.fullName))
      .map((a) => ({
      url: u(`/app/${a.owner}/${a.name}`),
      lastModified: new Date(a.pushedAt || built),
      changeFrequency: "weekly" as const,
      priority: a.stars > 10000 ? 0.8 : 0.6,
    })),
    // only developers with 2+ listed apps (or a featured product) are worth indexing
    ...[...new Set([...SITE.products.map((r) => r.split("/")[0]), ...catalogOwnerList().filter((d) => d.apps >= 2).map((d) => d.login)])].map((login) => ({ url: u(`/developer/${login}`), lastModified: built, changeFrequency: "weekly" as const, priority: SITE.products.some((r) => r.startsWith(login + "/")) ? 0.7 : 0.4 })),
  ];
}
