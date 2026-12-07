import { PLATFORM_ORDER, PLATFORMS, type PlatformId } from "./platforms";

/** Release files and installers: a click on one of these links counts as downloading an app. */
export const DOWNLOAD_RE = /\/releases\/download\/|\.(apk|ipa|exe|msi|msix|dmg|pkg|appimage|deb|rpm|flatpak|snap|zip|tar\.(gz|xz))(\?|$)/i;

export const isDownloadLink = (a: HTMLAnchorElement) => a.hasAttribute("data-download") || DOWNLOAD_RE.test(a.href);

/** "https://github.com/o/r/releases/download/v1/x.apk" → { repo: "o/r", file: "x.apk", platform: "android" } */
export function parseDownload(href: string, fromPath = ""): { repo: string; file: string; platform: PlatformId | "other" } | null {
  let u: URL;
  try { u = new URL(href); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const parts = u.pathname.split("/").filter(Boolean);
  const file = decodeURIComponent(parts[parts.length - 1] ?? "").slice(0, 120);
  const gh = u.host === "github.com" && parts[2] === "releases" ? `${parts[0]}/${parts[1]}` : "";
  const page = fromPath.match(/^\/app\/([^/]+)\/([^/]+)/);
  const repo = (gh || (page ? `${page[1]}/${page[2]}` : u.host)).slice(0, 120);
  const platform = PLATFORM_ORDER.find((id) => id !== "web" && PLATFORMS[id].asset.test(file)) ?? "other";
  return { repo, file, platform };
}
