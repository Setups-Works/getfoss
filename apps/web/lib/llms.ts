import { SITE } from "./site";
import { abs } from "./seo";
import { catalogAll, catalogDate } from "./catalog";
import { PLATFORMS, PLATFORM_ORDER } from "./platforms";
import type { App } from "./github";

const oneLine = (s: string, n = 160) => (s || "").replace(/\s+/g, " ").trim().slice(0, n);
const plats = (a: App) => Object.keys(a.downloads ?? {}).map((p) => PLATFORMS[p as keyof typeof PLATFORMS]?.label).filter(Boolean).join(", ");
const line = (a: App) => `- [${a.name}](${abs(`/app/${a.owner}/${a.name}`)}): ${oneLine(a.description)}${plats(a) ? ` (${plats(a)})` : ""}`;

/** llms.txt: concise, curated index (https://llmstxt.org). */
export function llmsTxt(): string {
  const apps = catalogAll();
  const out = [
    `# ${SITE.name}`,
    "",
    `> ${SITE.tagline}. ${apps.length.toLocaleString("en")} apps with direct download links taken from each project's own GitHub releases. Every app is open source; no account needed.`,
    "",
    "GetFoss lists apps found on GitHub. Each app page has the latest version, license, release notes, per-platform direct downloads and, for command-line tools, copyable install commands.",
    "",
    "## Browse",
    ...PLATFORM_ORDER.map((id) => `- [${PLATFORMS[id].label}](${abs(`/platform/${id}`)}): open-source ${id === "web" ? "web and self-hosted" : PLATFORMS[id].label} apps, most-starred first`),
    `- [All categories](${abs("/categories")})`,
    "",
    "## Site information",
    `- [Guides](${abs("/guides")}): how to install, verify and choose open-source apps`,
    `- [About](${abs("/about")}): how apps are found and checked`,
    `- [Submit an app](${abs("/submit")}): requirements for an app to be listed`,
    `- [Privacy](${abs("/privacy")})`,
    `- [Contact](${abs("/contact")})`,
    `- [Sitemap](${abs("/sitemap.xml")})`,
    "",
  ];
  for (const id of PLATFORM_ORDER) {
    const top = apps.filter((a) => a.downloads?.[id]).slice(0, 15);
    if (!top.length) continue;
    out.push(`## Top ${PLATFORMS[id].label} apps`, ...top.map(line), "");
  }
  out.push("## Optional", `- [Full catalog](${abs("/llms-full.txt")}): every listed app with description, license, version and links`, "");
  return out.join("\n");
}

/** llms-full.txt: the whole catalog, one block per app. */
export function llmsFull(): string {
  const apps = catalogAll();
  const out = [`# ${SITE.name}: full catalog`, "", `> ${apps.length} open-source apps. Catalog refreshed ${catalogDate || "daily"}. Source: GitHub releases.`, ""];
  for (const a of apps) {
    out.push(
      `## ${a.name}`,
      `URL: ${abs(`/app/${a.owner}/${a.name}`)}`,
      `Repository: ${a.url}`,
      `Developer: ${a.owner}`,
      `License: ${a.license || "n/a"}`,
      `Version: ${a.version ?? "n/a"}`,
      `Platforms: ${plats(a) || "n/a"}`,
      `Stars: ${a.stars}`,
      ...(a.topics.length ? [`Topics: ${a.topics.join(", ")}`] : []),
      "",
      oneLine(a.description, 400) || "No description.",
      "",
    );
  }
  return out.join("\n");
}
