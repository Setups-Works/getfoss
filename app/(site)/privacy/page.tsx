import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbSchema } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/privacy" }, description: "GetFoss has no accounts, ads or analytics. Here is exactly what is and is not collected.", title: "Privacy" };

export default function Privacy() {
  return (
    <article className="prose">
      <JsonLd data={[{ "@context": "https://schema.org", "@type": "WebPage", name: "Privacy", url: abs("/privacy") }, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Privacy", path: "/privacy" }])]} />
      <h1>Privacy</h1>
      <p className="lead">GetFoss has no accounts, no ads and no analytics. Last updated {SITE.updated}.</p>

      <h2>What we collect</h2>
      <p>Nothing about you is stored. Searches are processed by the server to return results and aren’t saved. Your light/dark choice is kept in your own browser (local storage) and never leaves it.</p>

      <h2>Third parties</h2>
      <ul>
        <li><b>GitHub.</b> App icons load from GitHub’s image servers, and Download buttons link straight to files on GitHub. When you use them, GitHub sees your request under its own privacy policy.</li>
        <li><b>Linked websites.</b> “Open” and website buttons take you to the project’s own site, which has its own policy.</li>
      </ul>

      <h2>Cookies</h2>
      <p>GetFoss sets no cookies.</p>

      <h2>Questions</h2>
      <p>{SITE.email ? <>Write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</> : "See the Contact page."}</p>
    </article>
  );
}
