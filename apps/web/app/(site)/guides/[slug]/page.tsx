import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { notFound } from "next/navigation";
import { AdSense } from "@/components/AdSense";
import { JsonLd } from "@/components/JsonLd";
import { catalogGet } from "@/lib/catalog";
import { GUIDES, guideBySlug } from "@/lib/guides";
import { abs, breadcrumbSchema, ORG_ID } from "@/lib/seo";

export const revalidate = 600;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = guideBySlug((await params).slug);
  if (!g) return { title: "Guide not found", robots: { index: false } };
  return {
    title: g.title,
    description: g.description,
    alternates: { canonical: `/guides/${g.slug}` },
    openGraph: { type: "article", url: `/guides/${g.slug}`, title: g.title, description: g.description, modifiedTime: g.updated },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const g = guideBySlug((await params).slug);
  if (!g) notFound();
  await ensureRuntime();
  const picks = (g.picks ?? []).map((p) => ({ ...p, app: catalogGet(p.repo) })).filter((p) => p.app);
  const more = GUIDES.filter((x) => x.slug !== g.slug).slice(0, 3);
  return (
    <article className="prose">
      <AdSense />
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: g.title,
            description: g.description,
            url: abs(`/guides/${g.slug}`),
            dateModified: g.updated,
            author: { "@id": ORG_ID },
            publisher: { "@id": ORG_ID },
          },
          breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }, { name: g.title, path: `/guides/${g.slug}` }]),
        ]}
      />
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/guides">Guides</Link></nav>
      <h1>{g.title}</h1>
      <p className="lead">{g.intro}</p>
      <p style={{ fontSize: 13, color: "var(--text-2)" }}>Last reviewed {g.updated}</p>
      {g.sections.map((s) => (
        <section key={s.h}>
          <h2>{s.h}</h2>
          {s.p?.map((t) => <p key={t}>{t}</p>)}
          {s.ul && <ul>{s.ul.map((t) => <li key={t}>{t}</li>)}</ul>}
          {s.code && <pre style={{ marginTop: 12, padding: 14, overflowX: "auto", borderRadius: 10, background: "var(--surface-2, rgba(128,128,128,.12))", fontSize: 14 }}><code>{s.code}</code></pre>}
        </section>
      ))}
      {picks.length > 0 && (
        <section>
          <h2>Apps mentioned</h2>
          <ul>
            {picks.map((p) => (
              <li key={p.repo}><Link href={`/app/${p.app!.owner}/${p.app!.name}`}>{p.app!.name}</Link>: {p.why}</li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>More guides</h2>
        <ul>{more.map((x) => <li key={x.slug}><Link href={`/guides/${x.slug}`}>{x.title}</Link></li>)}</ul>
      </section>
    </article>
  );
}
