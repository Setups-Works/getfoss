import { catalogGet } from "@/lib/catalog";
import { getIcon } from "@/lib/github";
import { loadRepo } from "@/lib/repo";
import { inlineImage, ogImage, OG_SIZE } from "@/lib/og";
import { platformList } from "@/lib/seo";
import { PLATFORMS } from "@/lib/platforms";

export const alt = "App on GetFoss";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ owner: string; repo: string }> }) {
  const { owner, repo } = await params;
  const app = catalogGet(`${owner}/${repo}`) ?? (await loadRepo(owner, repo).then((r) => r.app).catch(() => null));
  const iconUrl = app?.icon ?? (await getIcon(owner, repo, false).catch(() => undefined));
  const icon = await inlineImage(iconUrl);
  const plats = app ? platformList(app).map((p) => PLATFORMS[p].label).join(" · ") : "";
  const clean = (app?.description ?? "Open-source app").replace(/https?:\/\/\S+/g, "").replace(/\s+/g, " ").trim().replace(/[\s:,;-]+\w*:?$/, (m) => (m.endsWith(":") ? "" : m));
  const desc = clean.length > 130 ? clean.slice(0, 130).replace(/\s+\S*$/, "") + "…" : clean;
  return ogImage({
    title: app?.name ?? repo,
    sub: [plats || "Open source", app ? `${app.stars.toLocaleString("en")} stars` : ""].filter(Boolean).join("  ·  "),
    desc,
    icon,
    footer: `Free download · open source${app?.license ? ` · ${app.license}` : ""}`,
  });
}
