import type { Metadata } from "next";
import Link from "@/components/Link";
import { JsonLd } from "@/components/JsonLd";
import { GUIDES } from "@/lib/guides";
import { abs, breadcrumbSchema } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Guides",
  description: "Plain-language guides to installing, verifying and choosing free and open-source apps: APKs, checksums, Linux packages, self-hosting and licenses.",
  alternates: { canonical: "/guides" },
};

export default function Guides() {
  return (
    <article className="prose">
      <JsonLd data={[breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }]), { "@context": "https://schema.org", "@type": "CollectionPage", name: "GetFoss guides", url: abs("/guides") }]} />
      <h1>Guides</h1>
      <p className="lead">Short, practical articles on installing, checking and choosing open-source apps. Written by the GetFoss team.</p>
      <ul style={{ listStyle: "none", margin: "24px 0 0" }}>
        {GUIDES.map((g) => (
          <li key={g.slug} style={{ marginTop: 18 }}>
            <Link href={`/guides/${g.slug}`} style={{ color: "var(--accent)", fontWeight: 600, fontSize: 18 }}>{g.title}</Link>
            <p style={{ marginTop: 4 }}>{g.description}</p>
          </li>
        ))}
      </ul>
    </article>
  );
}
