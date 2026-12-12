import { allow, tooMany } from "@/lib/ratelimit";
import { NextResponse } from "next/server";
import { getIcon, pickAsset } from "@/lib/github";
import { loadRepo } from "@/lib/repo";
import { catalogHas } from "@/lib/catalog";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!allow(req, "check", 20)) return tooMany();
  const repo = new URL(req.url).searchParams.get("repo")?.trim().replace(/^https?:\/\/github\.com\//, "").replace(/\/$/, "") ?? "";
  if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    return NextResponse.json({ ok: false, error: "Enter a repository as owner/name, e.g. vercel/next.js" }, { status: 400 });
  }
  const [owner, name] = repo.split("/");
  const view = await loadRepo(owner, name).catch(() => null);
  const app = view?.app ?? null;
  if (!app) return NextResponse.json({ ok: false, error: "Repository not found (or it is private)." }, { status: 404 });

  const release = view?.release ?? null;
  const platforms = release
    ? PLATFORM_ORDER.filter((p) => p !== "web").flatMap((p) => {
        const a = pickAsset(release.assets, p);
        return a ? [{ id: p, label: PLATFORMS[p].label, file: a.name, size: a.size }] : [];
      })
    : [];

  const issues: string[] = [];
  if (!app.license) issues.push("No recognised open-source license. Add a LICENSE file (MIT, GPL, Apache-2.0, …).");
  if (!release) issues.push("No published GitHub release. Publish a release and attach installers to it.");
  else if (!platforms.length)
    issues.push("The latest release has no installable files GetFoss recognises (.apk, .ipa, .exe/.msi, .dmg/.pkg, .AppImage/.deb/.rpm/.flatpak/.snap).");
  const minStars = platforms.length ? Math.min(...platforms.map((p) => PLATFORMS[p.id as keyof typeof PLATFORMS].minStars)) : 0;
  if (platforms.length && app.stars < minStars)
    issues.push(`Needs at least ${minStars} stars to be discovered automatically (has ${app.stars}).`);

  const checks = [
    { label: "Open-source license", ok: !!app.license, detail: app.license || "Add a LICENSE file (MIT, GPL, Apache-2.0, …)." },
    { label: "Published release", ok: !!release, detail: release ? release.tag : "Publish a GitHub release and attach installers." },
    {
      label: "Installable files",
      ok: platforms.length > 0,
      detail: platforms.length ? platforms.map((p) => p.label).join(", ") : "Attach .apk, .ipa, .exe/.msi, .dmg/.pkg, .AppImage/.deb/.rpm files to the release.",
    },
    {
      label: "Stars threshold",
      ok: platforms.length > 0 && app.stars >= minStars,
      detail: platforms.length ? `${app.stars.toLocaleString()} of ${minStars} needed for automatic discovery` : "Checked once the release has installable files.",
    },
  ];

  return NextResponse.json({
    ok: true,
    checks,
    app: { fullName: app.fullName, description: app.description, stars: app.stars, license: app.license, icon: (await getIcon(owner, name, false)) ?? null, platform: platforms[0]?.id ?? null },
    version: release?.tag ?? null,
    platforms,
    issues,
    listed: catalogHas(app.fullName),
    eligible: issues.length === 0,
  });
}
