import { AdSense } from "@/components/AdSense";
import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { breadcrumbSchema, itemListSchema } from "@/lib/seo";
import { Grid } from "@/components/AppTile";
import { MoreGrid } from "@/components/MoreGrid";
import { catalogCategory } from "@/lib/catalog";
import { CATEGORIES, CATEGORY_ORDER, isCategory } from "@/lib/categories";
import { PLATFORMS, PLATFORM_ORDER, isPlatform } from "@/lib/platforms";

export const revalidate = 3600; // admin changes show up at once: the admin actions revalidate
export const dynamicParams = false;
export const generateStaticParams = () => CATEGORY_ORDER.map((slug) => ({ slug }));

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ p?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategory(slug)) return {};
  const c = CATEGORIES[slug];
  return {
    title: `${c.label}: open-source apps`,
    description: c.blurb,
    alternates: { canonical: `/category/${slug}` },
    openGraph: { type: "website", url: `/category/${slug}`, title: `Open-source ${c.label.toLowerCase()} apps`, description: c.blurb, images: ["/og.png"] },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  if (!isCategory(slug)) notFound();
  const { p } = await searchParams;
  const platform = p && isPlatform(p) ? p : undefined;
  await ensureRuntime();
  const c = CATEGORIES[slug];
  // listed apps render at once; the grid then adds matching apps fetched live from GitHub
  const apps = catalogCategory(slug, 2000, platform);
  return (
    <>
      <JsonLd data={[itemListSchema(`Open-source ${c.label} apps`, apps, `/category/${slug}`), breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Categories", path: "/categories" }, { name: c.label, path: `/category/${slug}` }])]} />
      <AdSense />
      <nav className="crumbs"><a href="/">Home</a><span>/</span><a href="/categories">Categories</a><span>/</span><span className="cur">{c.label}</span></nav>
      <section className="sec" style={{ marginTop: 24 }}>
        <div className="sec-h"><h1>{c.label} apps</h1><span style={{ fontSize: 14 }}>{apps.length} apps</span></div>
        <p className="cat-sub">{c.blurb}</p>
        <div className="chips cat-plats" aria-label="Platform">
          <Link href={`/category/${slug}`} className={"chip sm" + (!platform ? " on" : "")}>Any platform</Link>
          {PLATFORM_ORDER.map((id) => (
            <Link key={id} href={`/category/${slug}?p=${id}`} className={"chip sm" + (platform === id ? " on" : "")}>{PLATFORMS[id].label}</Link>
          ))}
        </div>
        {c.discover || apps.length
          ? <MoreGrid key={platform ?? "all"} apps={apps} platform={platform} empty={`No ${c.label.toLowerCase()} apps${platform ? ` for ${PLATFORMS[platform].label}` : ""} yet.`} />
          : <Grid apps={apps} empty={`No ${c.label.toLowerCase()} apps yet.`} />}
      </section>
    </>
  );
}
