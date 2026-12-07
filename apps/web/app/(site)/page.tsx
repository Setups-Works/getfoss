import { AdSense } from "@/components/AdSense";
import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { itemListSchema } from "@/lib/seo";
import { Hero, type Slide } from "@/components/Hero";
import { Grid } from "@/components/AppTile";
import { getPlatformApps, safe, type App } from "@/lib/github";
import { catalogFeatured, catalogPlatform, catalogReady, catalogSponsored } from "@/lib/catalog";
import { PLATFORMS, PLATFORM_ORDER, type PlatformId } from "@/lib/platforms";

export const revalidate = 60; // admin changes (sponsors, featured, hidden) show up within ~1 minute

export const metadata: Metadata = { title: { absolute: "GetFoss: free and open-source apps" }, alternates: { canonical: "/" } };

const slides: Slide[] = [
  { over: "Now on mobile", title: "GetFoss is now on Android: download, install and update apps from your phone", cta: "Get the app", href: "/get-app?download=1", bg: "linear-gradient(135deg,#0061E0,var(--accent))", logo: true },
  { over: "Welcome", title: "GetFoss: free and open-source apps, for every device you own", cta: "Start exploring", href: "/platform/android", bg: "linear-gradient(135deg,#1453B8,#3F8CFF)" },
  { over: "Linux", title: "The best open-source desktop apps for Linux", cta: "Browse Linux", href: "/platform/linux", bg: "linear-gradient(160deg,#3A2430,#8A3A2E 60%,#D9783A)" },
  { over: "Android", title: "Replace your closed-source apps with FOSS alternatives", cta: "Browse Android", href: "/platform/android", bg: "linear-gradient(135deg,#2F7D32,#66B53F)" },
  { over: "Self-hosted", title: "Run your own services: web apps you can host anywhere", cta: "Browse web apps", href: "/platform/web", bg: "linear-gradient(135deg,#5B2A9E,#A45BE0)" },
];

async function load(id: PlatformId): Promise<App[]> {
  // Catalog first (fast, no API calls); live GitHub only if the ingest hasn't run yet.
  return catalogReady ? catalogPlatform(id, 8) : safe(getPlatformApps(id, 8), []);
}

export default async function Home() {
  await ensureRuntime();
  const lists = await Promise.all(PLATFORM_ORDER.map(load));
  const picks = catalogFeatured(8);
  const sponsored = catalogSponsored(4);
  return (
    <>
      <JsonLd data={itemListSchema("Featured open-source apps", lists.flat(), "/")} />
      <AdSense />
      <Hero slides={slides} />
      {sponsored.length > 0 && (
        <section className="sec" id="sponsored">
          <div className="sec-h"><h2>Sponsored</h2><span style={{ fontSize: 13 }}>Paid placements, clearly labelled</span></div>
          <Grid apps={sponsored} />
        </section>
      )}
      {picks.length > 0 && (
        <section className="sec" id="picks">
          <div className="sec-h"><h2>Editor’s picks</h2></div>
          <Grid apps={picks} />
        </section>
      )}
      {PLATFORM_ORDER.map((id, k) => (
        <section className="sec" key={id} id={id}>
          <div className="sec-h">
            <h2>{PLATFORMS[id].label}</h2>
            <Link className="link" href={`/platform/${id}`}>All {PLATFORMS[id].label} apps</Link>
          </div>
          <Grid apps={lists[k]} platform={id} />
        </section>
      ))}
    </>
  );
}
