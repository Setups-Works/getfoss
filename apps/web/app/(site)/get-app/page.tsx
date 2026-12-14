import type { Metadata } from "next";
import Link from "@/components/Link";
import { Suspense } from "react";
import { AutoDownload } from "@/components/AutoDownload";
import { Icon } from "@/components/Icon";
import { JsonLd } from "@/components/JsonLd";
import { bytes } from "@/lib/format";
import { getLatestRelease, pickAsset } from "@/lib/github";
import { abs, breadcrumbSchema } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/get-app" }, description: "Download the GetFoss app for Android to find, install, update and remove open-source apps on your phone.", title: "Download the GetFoss app" };
export const revalidate = 600; // a new release is offered within about ten minutes

/** The newest APK of GetFoss itself, or null until one is released. */
async function latestApk() {
  const [owner, repo] = new URL(SITE.repo).pathname.slice(1).split("/");
  // not loadRepo(): it keeps GitHub's answer for an hour, which hid a new release for that long
  const release = await getLatestRelease(owner, repo, revalidate, true);
  const file = release && pickAsset(release.assets, "android");
  return file ? { ...file, tag: release.tag } : null;
}

export default async function GetApp() {
  const apk = await latestApk();
  return (
    <article className="prose">
      <JsonLd data={[breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Download the app", path: "/get-app" }]), { "@context": "https://schema.org", "@type": "WebPage", name: "Download the GetFoss app", url: abs("/get-app") }]} />
      <h1>Download the GetFoss app</h1>
      <p className="lead">Find, install, update and remove open-source apps on your Android phone.</p>

      <div className="get-btns">
        {apk ? (
          <a className="btn-dl" href={apk.url}><Icon n="download" size={20} />Download {apk.tag} for Android ({bytes(apk.size)})</a>
        ) : (
          <button type="button" className="btn-dl" disabled><Icon n="download" size={20} />Android app coming soon</button>
        )}
        <a className="btn-2" href={`${SITE.repo}/releases`} target="_blank" rel="noopener noreferrer"><Icon n="github" size={20} />Releases on GitHub</a>
      </div>
      {apk ? (
        <>
          <p>Latest release: <b>{apk.tag}</b>. Open the file after it downloads. Android will ask you to allow your browser to install apps.</p>
          <Suspense><AutoDownload url={apk.url} /></Suspense>
        </>
      ) : (
        <p>The first Android release isn’t out yet.</p>
      )}

      <h2>What you get</h2>
      <ul>
        <li>Downloads with progress, then install from inside the app.</li>
        <li>Your apps: see what’s installed, update it or uninstall it.</li>
        <li>Tapping an Android download on this website opens it in GetFoss, if you have the app.</li>
      </ul>

      <p>GetFoss is <Link href="/about">open source</Link>, and the app downloads each file straight from the project’s GitHub release.</p>
    </article>
  );
}
