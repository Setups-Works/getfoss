import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";
import { LOCALES } from "@/lib/i18n";

// Search results link to yet more searches: crawlers never run out of them, and each one costs a server render.
const SEARCH = ["/search", ...LOCALES.map((l) => `/${l.code}/search`)];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: ["/api/", "/admin", ...SEARCH] },
      // These crawlers used up the hosting limits. Vercel's firewall rule "Block AI crawlers" refuses them too.
      { userAgent: ["GPTBot", "ClaudeBot", "PerplexityBot", "GoogleOther", "CCBot", "meta-externalagent", "Amazonbot", "Bytespider", "MJ12bot", "BigChipsExtract"], disallow: "/" },
    ],
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
