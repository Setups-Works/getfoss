import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbSchema } from "@/lib/seo";
import { SubmitChecker } from "@/components/SubmitChecker";

export const metadata: Metadata = { alternates: { canonical: "/submit" }, description: "Check whether your GitHub repository qualifies to be listed on GetFoss automatically.", title: "Submit an app" };

export default function Submit() {
  return (
    <article className="prose">
      <JsonLd data={[{ "@context": "https://schema.org", "@type": "WebPage", name: "Submit an app", url: abs("/submit") }, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Submit an app", path: "/submit" }])]} />
      <h1>Submit an app</h1>
      <p className="lead">There’s no form to fill in: GetFoss finds apps on GitHub automatically every day. Paste your repository to see if it qualifies.</p>

      <SubmitChecker />

      <h2>To be listed, your repo needs</h2>
      <ul>
        <li>To be public, not archived, and not a fork.</li>
        <li>An open-source license (MIT, GPL, Apache-2.0, …).</li>
        <li>A published <b>GitHub release</b> with installers attached. Use the usual file types: <code>.apk</code>, <code>.ipa</code>, <code>.exe</code>/<code>.msi</code>, <code>.dmg</code>/<code>.pkg</code>, <code>.AppImage</code>/<code>.deb</code>/<code>.rpm</code>/<code>.flatpak</code>/<code>.snap</code>.</li>
        <li>A topic that says what it is, such as <code>android-app</code>, <code>windows-app</code>, <code>macos-app</code>, <code>linux-app</code>, <code>ios-app</code> or <code>self-hosted</code>, plus enough stars to be discovered (300–1,500 depending on platform).</li>
      </ul>
    </article>
  );
}
