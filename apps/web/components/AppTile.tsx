import Link from "@/components/Link";
import type { App } from "@/lib/github";
import { bytes, compact, isRecent } from "@/lib/format";
import { appPlatform } from "@/lib/icon";
import { PLATFORMS, type PlatformId } from "@/lib/platforms";
import { autoCategories, CATEGORIES } from "@/lib/categories";
import { AppIcon } from "./AppIcon";
import { LicenseShield } from "@/components/LicenseShield";
import { Icon } from "./Icon";

function badges(app: App): { text: string; cls: string }[] {
  const out: { text: string; cls: string }[] = [];
  if (!app.license) out.push({ text: "No license", cls: "warn" });
  const ids = Object.keys(app.downloads ?? {}) as PlatformId[];
  const min = ids.length ? Math.min(...ids.map((i) => PLATFORMS[i].minStars)) : 0;
  if (ids.length && app.stars > 0 && app.stars < min) out.push({ text: `${app.stars}★ · low stars`, cls: "warn" });
  if (!ids.length && !app.version) out.push({ text: "No release", cls: "mute" });
  if (app.sponsored) out.unshift({ text: "Sponsored", cls: "spon" });
  return out;
}

export function AppTile({ app, platform, bare }: { app: App; platform?: PlatformId; bare?: boolean }) {
  const d = app.download;
  // `bare`: lists of tools and skills, where having no release or installer is normal
  const bs = badges(app).filter((b) => !bare || b.cls === "spon");
  // listed apps carry their categories (admin choice included); live GitHub results are guessed here
  const cat = (app.categories ?? autoCategories(app))[0];
  return (
    <div className="card app-tile">
      <Link prefetch={false} className="stretch" href={`/app/${app.owner}/${app.name}${platform ? `?p=${platform}` : ""}`} aria-label={`${app.name} details`} />
      {isRecent(app.pushedAt) && (
        <span className="upd" title="Recently updated"><svg viewBox="0 0 24 24"><path d="M12 19V5M5 12l7-7 7 7" /></svg></span>
      )}
      {d?.file && d.size > 0 && <span className="size">{bytes(d.size)}</span>}
      <AppIcon icon={app.icon} name={app.name} platform={appPlatform(app, platform)} />
      <span className="t"><span translate="no">{app.name}</span><LicenseShield license={app.license} /></span>
      <span className="v">{app.version ?? (app.stars > 0 ? `★ ${compact(app.stars)}` : "")}</span>
      <span className="c">{app.version && app.stars > 0 ? `★ ${compact(app.stars)} · ` : ""}<span translate="no">{app.language ?? app.license}</span></span>
      {cat !== "other" && <span className="cat-bdg"><Icon n={CATEGORIES[cat].icon} />{CATEGORIES[cat].label}</span>}
      {bs.length > 0 && <span className="bdg">{bs.map((b) => <i key={b.text} className={b.cls}>{b.text}</i>)}</span>}
    </div>
  );
}

export function Grid({ apps, empty, platform, bare }: { apps: App[]; empty?: React.ReactNode; platform?: PlatformId; bare?: boolean }) {
  if (!apps.length)
    return (
      <div className="empty">
        {empty ?? "No apps to show right now."}
      </div>
    );
  return <div className="grid">{apps.map((a) => <AppTile key={a.fullName} app={a} platform={platform} bare={bare} />)}</div>;
}
