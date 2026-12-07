import { AdSense } from "@/components/AdSense";
import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, itemListSchema } from "@/lib/seo";
import { Grid } from "@/components/AppTile";
import { MoreGrid } from "@/components/MoreGrid";
import { getPlatformApps, safe } from "@/lib/github";
import { catalogPlatform, catalogReady } from "@/lib/catalog";
import { PLATFORMS, PLATFORM_ORDER, isPlatform } from "@/lib/platforms";

export const revalidate = 60; // admin changes (sponsors, featured, hidden) show up within ~1 minute
export const dynamicParams = false;
export const generateStaticParams = () => PLATFORM_ORDER.map((slug) => ({ slug }));

const BLURB: Record<string, string> = {
  android: "Free, open-source Android apps with direct APK downloads. Privacy-friendly alternatives, no Play Store account needed.",
  ios: "Open-source iOS apps and IPA downloads from GitHub releases.",
  windows: "Free, open-source Windows apps: installers (.exe, .msi) straight from each project's GitHub releases.",
  macos: "Free, open-source macOS apps: .dmg and .pkg downloads straight from each project's GitHub releases.",
  linux: "Free, open-source Linux apps: AppImage, .deb, .rpm, Flatpak and Snap downloads from GitHub releases.",
  web: "Self-hosted and web apps you can run on your own server: open-source alternatives to SaaS.",
};

const GUIDE: Record<string, string[]> = {
  android: ["Download the .apk and open it. Android will ask you to allow installs from your browser; allow it for this install, then switch it off again.", "If several files are offered, arm64-v8a suits most phones made in recent years. A “universal” APK runs on any of them but is larger."],
  ios: ["iPhones and iPads don’t install .ipa files directly. You need a sideloading tool and an Apple ID, or an alternative marketplace where your region allows one.", "Apps signed with a free Apple ID expire after a few days and must be refreshed, so check the project’s own instructions first."],
  windows: ["Run the .exe or .msi installer, or unzip a portable build. SmartScreen may warn about unsigned open-source apps; confirm the file came from the project’s release page before continuing.", "Most PCs need the x64 file. Choose arm64 only for Windows on Arm devices."],
  macos: ["Open the .dmg and drag the app to Applications, or run the .pkg installer. Apps that aren’t notarized are blocked at first launch; allow them under System Settings → Privacy & Security.", "Pick arm64 (Apple silicon) for M-series Macs and x64 for Intel Macs."],
  linux: ["AppImage files run on most distributions: mark the file executable and open it. Use .deb on Debian and Ubuntu, .rpm on Fedora and openSUSE, or Flatpak or Snap where offered.", "Packages from your distribution’s repository update automatically; files downloaded from a release page usually don’t."],
  web: ["Self-hosted apps run on your own server or computer, usually with Docker. Read the project’s install guide and check its hardware needs.", "You are responsible for updates, backups and security, so don’t expose a service to the internet without authentication and HTTPS."],
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  if (!isPlatform(slug)) return {};
  const label = PLATFORMS[slug].label;
  return {
    title: `Best open-source ${label} apps: free downloads`,
    description: BLURB[slug],
    alternates: { canonical: `/platform/${slug}` },
    openGraph: { type: "website", url: `/platform/${slug}`, title: `Open-source ${label} apps`, description: BLURB[slug], images: ["/opengraph-image"] },
  };
}

export default async function PlatformPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isPlatform(slug)) notFound();
  await ensureRuntime();
  const apps = catalogReady ? catalogPlatform(slug, 2000) : await safe(getPlatformApps(slug, 40), []);
  return (
    <>
      <JsonLd data={[itemListSchema(`Open-source ${PLATFORMS[slug].label} apps`, apps, `/platform/${slug}`), breadcrumbSchema([{ name: "Home", path: "/" }, { name: PLATFORMS[slug].label, path: `/platform/${slug}` }])]} />
      <AdSense />
      <nav className="crumbs"><a href="/">Home</a><span>/</span><span className="cur">{PLATFORMS[slug].label}</span></nav>
      <section className="sec" style={{ marginTop: 24 }}>
        <div className="sec-h"><h2>{PLATFORMS[slug].label}</h2><span style={{ fontSize: 14 }}>{apps.length} apps</span></div>
        <p className="cat-sub">{BLURB[slug]}</p>
        {apps.length ? <MoreGrid apps={apps} platform={slug} /> : <Grid apps={apps} platform={slug} />}
      </section>
      <section className="prose guide">
        <h2>Installing apps on {slug === "web" ? "your own server" : PLATFORMS[slug].label}</h2>
        {GUIDE[slug].map((t) => <p key={t}>{t}</p>)}
      </section>
    </>
  );
}
