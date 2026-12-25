import type { Metadata } from "next";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbSchema } from "@/lib/seo";
import Link from "@/components/Link";

export const metadata: Metadata = { alternates: { canonical: "/about" }, description: "How GetFoss finds, checks and lists free open-source apps from GitHub releases.", title: "About" };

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

      <h2>Open source, by Setups Works</h2>
      <p>GetFoss is itself open source (MIT) and is built and maintained by <a href="https://github.com/Setups-Works" target="_blank" rel="noopener noreferrer">Setups Works</a>. The code is on <a href="https://github.com/Setups-Works/getfoss" target="_blank" rel="noopener noreferrer">GitHub</a>: star it, file issues or send a pull request.</p>

      <h2>List your open-source app</h2>
      <p>Any open-source project can be listed. Publish a release with installable files, keep an open-source <code>LICENSE</code>, and add a topic such as <code>android</code>, <code>windows</code> or <code>self-hosted</code>. Not showing up yet? Use <Link href="/submit">Submit</Link> to check what’s missing and request a listing.</p>

      <h2>How overviews are written</h2>
      <p>Prominent apps have an “About” section: what the app does, who it suits, how to start and how it compares. It is based on the project’s own documentation and shows the date it was last reviewed. Editor’s picks need an open-source license, a published release and a record of use. GetFoss’s own projects say so on their pages.</p>

      <h2>A note on safety</h2>
      <p>Listing doesn’t mean audited, and GetFoss never promises that an app is safe. Each app page shows the checks we have results for:</p>
      <ul>
        <li><b>Checksum.</b> The SHA-256 that GitHub recorded for each main download, so you can confirm that you got the developer’s file. The Android app compares it for you before installing.</li>
        <li><b>Malware scan.</b> Most listed files have not been scanned by GetFoss. When a file has been, with <a href="https://www.clamav.net" target="_blank" rel="noopener noreferrer">ClamAV</a>, its page shows the result. A scan only recognises known malware. A flagged project has its downloads withheld until somebody reviews it.</li>
        <li><b>Vulnerabilities.</b> The security advisories the project has published on GitHub, and its <a href="https://scorecard.dev" target="_blank" rel="noopener noreferrer">OpenSSF Scorecard</a>, which rates development practices.</li>
      </ul>
      <p>The checks are open source too: read the <a href="https://github.com/Setups-Works/getfoss/blob/main/apps/web/scripts/scan.ts" target="_blank" rel="noopener noreferrer">scanner</a>. GetFoss doesn’t review the apps’ source code, so check a project before installing anything.</p>

      <p><Link href="/submit">Check whether your app is listed →</Link></p>
    </article>
  );
}
