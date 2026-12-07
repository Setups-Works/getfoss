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
      <nav className="crumbs"><a href="/">Home</a><span>/</span><span className="cur">{PLATFORMS[slug].label}</span></nav>
      <section className="sec" style={{ marginTop: 24 }}>
        <div className="sec-h"><h2>{PLATFORMS[slug].label}</h2><span style={{ fontSize: 14 }}>{apps.length} apps</span></div>
        {apps.length ? <MoreGrid apps={apps} platform={slug} /> : <Grid apps={apps} platform={slug} />}
      </section>
    </>
  );
}
