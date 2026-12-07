import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogAll } from "@/lib/catalog";
import { SITE } from "@/lib/site";

export const revalidate = 3600;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** RSS 2.0 feed of the most recently updated apps: helps discovery and aggregators. */
export async function GET() {
  await ensureRuntime();
  const items = [...catalogAll()]
    .sort((a, b) => +new Date(b.pushedAt || 0) - +new Date(a.pushedAt || 0))
    .slice(0, 50)
    .map((a) => {
      const url = `${SITE.url}/app/${a.owner}/${a.name}`;
      return `<item><title>${esc(a.name + (a.version ? " " + a.version : ""))}</title><link>${url}</link><guid isPermaLink="true">${url}</guid>${a.pushedAt ? `<pubDate>${new Date(a.pushedAt).toUTCString()}</pubDate>` : ""}<description>${esc(a.description || "")}</description></item>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(SITE.name)}: recently updated open-source apps</title><link>${SITE.url}</link><atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml"/><description>${esc(SITE.tagline)}</description><language>en</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8" } });
}
