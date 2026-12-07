import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbSchema } from "@/lib/seo";
import Link from "next/link";

export const metadata: Metadata = { alternates: { canonical: "/about" }, description: "How GetFoss finds, verifies and lists free open-source apps from GitHub releases.", title: "About" };

export default function About() {
  return (
    <article className="prose">
      <JsonLd data={[{ "@context": "https://schema.org", "@type": "AboutPage", name: "About GetFoss", url: abs("/about") }, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "About GetFoss", path: "/about" }])]} />
      <h1>About GetFoss</h1>
      <p className="lead">GetFoss is an app store for free and open-source software: one place to find and download apps for Android, iOS, Windows, macOS, Linux and the web.</p>

      <h2>How it works</h2>
      <p>GetFoss doesn’t host any files. Every day it scans public GitHub repositories, keeps the ones with an open-source license, and reads each project’s latest release to find installers for each platform. The Download button on every app is a direct link to that file on GitHub, so you always get the developer’s own build.</p>

      <h2>What gets listed</h2>
      <ul>
        <li>Public, non-archived, non-fork repositories with a recognised open-source license.</li>
        <li>A published release with a file for the platform: <code>.apk</code>, <code>.ipa</code>, <code>.exe</code>/<code>.msi</code>, <code>.dmg</code>/<code>.pkg</code>, or <code>.AppImage</code>/<code>.deb</code>/<code>.rpm</code>/<code>.flatpak</code>/<code>.snap</code>.</li>
        <li>Web apps are self-hosted projects, linked to their site or source.</li>
      </ul>

      <h2>A note on safety</h2>
      <p>Listing doesn’t mean audited. GetFoss doesn’t review or scan the code or the binaries. Check the project page and its source before installing anything.</p>

      <p><Link href="/submit">Check whether your app is listed →</Link></p>
    </article>
  );
}
