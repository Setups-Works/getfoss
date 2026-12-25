import { AdSense } from "@/components/AdSense";
import { ApkLink } from "@/components/ApkLink";
import { GetFossButton } from "@/components/GetFossButton";
import { SidebarAd } from "@/components/SidebarAd";
import { adsAllowed } from "@/lib/ads";
import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import { LicenseShield } from "@/components/LicenseShield";
import { Icon } from "@/components/Icon";
import { GhError, getIcon, getInstallCommands, getPlayPackage, getScreenshots, pickAsset, type Asset } from "@/lib/github";
import { loadRepo } from "@/lib/repo";
import { playUrl } from "@/lib/playstore";
import { catalogGet, catalogSimilar, categoriesOf, isBlocked, isHeld } from "@/lib/catalog";
import { securityOf, type ListedFile } from "@/lib/security";
import { SecurityCard } from "@/components/SecurityCard";
import { CATEGORIES } from "@/lib/categories";
import { Busy } from "@/components/Busy";
import { JsonLd } from "@/components/JsonLd";
import { appDescription, appSchema, breadcrumbSchema, platformList } from "@/lib/seo";
import { appPlatform, PLATFORM_BG } from "@/lib/icon";
import { AppIcon } from "@/components/AppIcon";
import { CopyCommand, CopyPrimary } from "@/components/CopyCommand";
import { ReleasesModal } from "@/components/ReleasesModal";
import { BackButton } from "@/components/BackButton";
import { Markdown } from "@/components/Markdown";
import { Expandable } from "@/components/Expandable";
import { ShareButton } from "@/components/ShareButton";
import { DownloadRows, PrimaryDownload } from "@/components/PlatformFirst";
import { writeupOf } from "@/lib/writeups";
import { AboutApp } from "@/components/AboutApp";
import { PLATFORMS, PLATFORM_ORDER, type PlatformId } from "@/lib/platforms";
import { ago, bytes, compact, isRecent } from "@/lib/format";

export const revalidate = 3600; // built once and kept for an hour; the admin actions revalidate it sooner
// no page is built ahead of time: each is built on its first visit, then kept (a route without this always runs per request)
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: { params: Promise<{ owner: string; repo: string }> }): Promise<Metadata> {
  const { owner, repo } = await params;
  await ensureRuntime();
  if (isBlocked(`${owner}/${repo}`)) return { title: "App not found", robots: { index: false } };
  let app;
  try {
    app = (await loadRepo(owner, repo)).app;
  } catch (e) {
    const known = catalogGet(`${owner}/${repo}`);
    if (!known) return { title: e instanceof GhError && e.missing ? "App not found" : `${repo} by ${owner}`, robots: { index: false } };
    app = known;
  }
  const plats = platformList(app);
  const where = plats.length ? ` for ${plats.map((p) => PLATFORMS[p].label).join(", ")}` : "";
  const title = `${app.name}${where}: free open-source download`;
  const description = appDescription(app, plats);
  const path = `/app/${app.owner}/${app.name}`;
  return {
    title,
    description,
    keywords: [app.name, `${app.name} download`, `${app.name} open source`, ...app.topics.slice(0, 8)],
    alternates: { canonical: path },
    authors: [{ name: app.owner, url: `/developer/${app.owner}` }],
    // only apps with a license and our own write-up are for search engines; the rest stay reachable
    robots: app.license && writeupOf(app.fullName) ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", url: path, title: `${app.name}${where}`, description, images: ["/og.png"] },
    twitter: { card: "summary_large_image", title: `${app.name}${where}`, description },
  };
}

export default async function AppPage({ params }: { params: Promise<{ owner: string; repo: string }> }) {
  const { owner, repo } = await params;
  await ensureRuntime();
  if (isBlocked(`${owner}/${repo}`)) notFound();
  let app, release;
  try {
    ({ app, release } = await loadRepo(owner, repo));
  } catch (e) {
    const known = catalogGet(`${owner}/${repo}`);
    if (known) { app = known; release = null; } // GitHub is busy but the catalog still knows this app
    else if (e instanceof GhError && !e.missing) return <Busy what={`${owner}/${repo}`} />;
    else notFound();
  }
  const [similar, liveIcon, installs, shots, playId] = await Promise.all([
    Promise.resolve(catalogSimilar(app, 4)),
    catalogGet(app.fullName)?.icon ? Promise.resolve(undefined) : getIcon(owner, repo, false),
    catalogGet(app.fullName)?.installs ? Promise.resolve(catalogGet(app.fullName)!.installs!) : getInstallCommands(owner, repo),
    catalogGet(app.fullName)?.screenshots ? Promise.resolve(catalogGet(app.fullName)!.screenshots!) : getScreenshots(owner, repo),
    getPlayPackage(owner, repo, !!release && !!pickAsset(release.assets, "android")),
  ]);
  const icon = catalogGet(app.fullName)?.icon ?? liveIcon;
  const cats = categoriesOf(app);
  const writeup = writeupOf(app.fullName);
  const showAds = !!writeup && !!app.license && adsAllowed(app); // ads only beside our own text

  // one direct download per platform
  const perPlatform: { p: PlatformId; a: Asset }[] = [];
  if (release) {
    for (const p of PLATFORM_ORDER) {
      if (p === "web") continue;
      const a = pickAsset(release.assets, p);
      if (a) perPlatform.push({ p, a });
    }
    // the visitor's own platform is moved to the front in the browser (PlatformFirst), so this page is the same for everyone
  }
  const platform = perPlatform[0]?.p ?? appPlatform(app);
  const used = new Set(perPlatform.map((x) => x.a.name));
  const others = release?.assets.filter((a) => !used.has(a.name)) ?? [];
  const primary = perPlatform[0];
  const apk = perPlatform.find((x) => x.p === "android")?.a;
  // the files behind the buttons; the catalog's list stands in while GitHub is busy
  const listed: ListedFile[] = release ? perPlatform.map((x) => x.a) : Object.values(catalogGet(app.fullName)?.downloads ?? {}).filter((d) => d.file);
  const security = await securityOf(app.fullName, listed, release?.tag ?? catalogGet(app.fullName)?.version);
  const held = isHeld(app.fullName); // flagged by the malware scan: nothing to download until reviewed

  const platformNames = perPlatform.map((x) => PLATFORMS[x.p].label);
  if (playId && !platformNames.includes(PLATFORMS.android.label)) platformNames.push(PLATFORMS.android.label);

  // one big button and one list row per platform; the browser picks which comes first (PlatformFirst)
  const order: string[] = perPlatform.map((x) => x.p);
  const buttons: Record<string, React.ReactNode> = {};
  const rows: Record<string, React.ReactNode> = {};
  for (const { p, a } of perPlatform) {
    const label = `Download for ${PLATFORMS[p].label} (${bytes(a.size)})`;
    buttons[p] = p === "android"
      ? <ApkLink className="btn-dl" repo={app.fullName} url={a.url}><Icon n="download" size={20} />{label}</ApkLink>
      : <a className="btn-dl" href={a.url}><Icon n="download" size={20} />{label}</a>;
    const row = (
      <>
        <Icon n={p} size={22} />
        <span className="tx"><b>{PLATFORMS[p].label}</b><span translate="no">{a.name}</span></span>
        <span className="sz">{bytes(a.size)}</span>
        <span className="go"><Icon n="download" size={18} /></span>
      </>
    );
    const link = { className: "dl-row", "aria-label": `Download for ${PLATFORMS[p].label}` };
    rows[p] = p === "android" ? <ApkLink repo={app.fullName} url={a.url} {...link}>{row}</ApkLink> : <a href={a.url} {...link}>{row}</a>;
  }

  const schemaPlats = perPlatform.length ? perPlatform.map((x) => x.p) : platformList(app);
  return (
    <>
      <JsonLd
        data={[
          appSchema(app, { platforms: schemaPlats, release, icon, downloadUrl: held ? undefined : primary?.a.url }),
          breadcrumbSchema([{ name: "Home", path: "/" }, { name: schemaPlats[0] ? PLATFORMS[schemaPlats[0]].label : "Apps", path: schemaPlats[0] ? `/platform/${schemaPlats[0]}` : "/" }, { name: app.name, path: `/app/${app.owner}/${app.name}` }]),
        ]}
      />
      {showAds && <AdSense />}
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span><Link href={`/developer/${app.owner}`}>{app.owner}</Link><span>/</span><span className="cur" translate="no">{app.name}</span>
      </nav>
      <div className="detail">
        <div className="col">
          <article className="card hcard o1">
            <div className="band" style={platform ? { background: PLATFORM_BG[platform], opacity: 0.35 } : undefined} />
            <BackButton />
            {isRecent(app.pushedAt) && <span className="badge-up">UPDATED</span>}
            <AppIcon icon={icon} name={app.name} platform={platform} className="big-ic" />
            <div className="acts">
              <ShareButton title={app.name} />
              <a href={app.url} target="_blank" rel="noreferrer" aria-label="View on GitHub"><Icon n="github" /></a>
              {app.homepage && <a href={app.homepage} target="_blank" rel="noreferrer" aria-label="Website"><Icon n="external" /></a>}
            </div>
            <div className="meta">
              {app.stars > 0 && <span><Icon n="star" filled />{compact(app.stars)}</span>}
              {app.forks > 0 && <span><Icon n="fork" />{compact(app.forks)}</span>}
              <span><Icon n="clock" />{ago(app.pushedAt)}</span>
            </div>
            <h1><span translate="no">{app.name}</span> <LicenseShield license={app.license} size={24} /></h1>
            <p className="desc">{app.description || "No description provided."}</p>
            <div className="tags">{app.topics.slice(0, 10).map((t) => <Link key={t} href={`/search?q=${t}`} rel="nofollow" prefetch={false}>{t}</Link>)}</div>
          </article>

          {writeup && <AboutApp name={app.name} w={writeup} />}

          {shots.length > 0 && (
            <section className="card pad o1 shots" aria-label="Screenshots">
              <h2 className="h2">Screenshots</h2>
              <div className="shots-row">
                {shots.map((u, i) => (
                  <a key={u} href={u} target="_blank" rel="noreferrer" aria-label={`Screenshot ${i + 1}`}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={u} alt={`${app.name} screenshot ${i + 1}`} loading="lazy" referrerPolicy="no-referrer" />
                  </a>
                ))}
              </div>
            </section>
          )}

          {release?.body && (
            <section className="card pad o4">
              <h2 className="h2">What’s new in {release.tag}</h2>
              <Expandable max={360}><Markdown>{release.body.slice(0, 20000)}</Markdown></Expandable>
            </section>
          )}
        </div>

        <aside className="col">
          <section className="card pad o2">
            <dl className="spec">
              <dt>Version</dt><dd>{release?.tag ?? "—"}</dd>
              <dt>{cats.length > 1 ? "Categories" : "Category"}</dt>
              <dd>{cats.map((c, i) => <span key={c}>{i > 0 && ", "}<Link className="link" href={`/category/${c}`}>{CATEGORIES[c].label}</Link></span>)}</dd>
              <dt>Developer</dt><dd><Link className="link" href={`/developer/${app.owner}`}>{app.owner}</Link></dd>
              <dt>License</dt><dd>{app.license ? `Free · Open source (${app.license})` : "None found"}</dd>
              <dt>Platforms</dt><dd>{platformNames.length ? platformNames.join(", ") : installs.length ? "Command line" : "Source code"}</dd>
              {playId && (<><dt>Package</dt><dd>{playId}</dd></>)}
              {app.language && (<><dt>Language</dt><dd translate="no">{app.language}</dd></>)}
              {release?.publishedAt && (<><dt>Released</dt><dd>{ago(release.publishedAt)}</dd></>)}
            </dl>
            {held ? (
              <a className="sec-sum bad" href="#security">
                <Icon n="alert" size={22} />
                <div><b>Downloads held</b><p>The malware scan flagged a file. See the security checks.</p></div>
              </a>
            ) : primary ? (
              <PrimaryDownload order={order} buttons={buttons} />
            ) : installs.length > 0 ? (
              <>
                <CopyPrimary cmd={installs[0].cmd} />
                {app.homepage && (
                  <a className="btn-2" href={app.homepage} target="_blank" rel="noreferrer">Open website</a>
                )}
              </>
            ) : (
              <>
                <CopyPrimary cmd={`git clone ${app.url}.git`} label="Copy clone command" />
                {app.homepage && (
                  <a className="btn-2" href={app.homepage} target="_blank" rel="noreferrer">Open website</a>
                )}
              </>
            )}
            {!held && apk && <GetFossButton repo={app.fullName} name={app.name} url={apk.url} />}
            {!held && playId && (
              <a className="btn-2" href={playUrl(playId)} target="_blank" rel="noreferrer">
                <Icon n="android" size={18} />Get it on Google Play
              </a>
            )}
            {!held && release && <ReleasesModal repo={app.fullName} repoUrl={app.url} />}
            <div className="safe"><Icon n="shield" size={22} /><span>{app.license ? `Open source · license ${app.license}` : "The code is public, but we found no license file. Without one you may not have the right to reuse or share it. Ask the developer first."}</span></div>
          </section>

          <SecurityCard security={security} />

          {!held && !primary && (
            <section className="card pad o3">
              <h2 className="h2" style={{ fontSize: 16, marginBottom: 4 }}>Get the source</h2>
              <CopyCommand manager="git" cmd={`git clone ${app.url}.git`} />
              <CopyCommand manager="ssh" cmd={`git clone git@github.com:${app.fullName}.git`} />
              <a className="dl-row" href={`${app.url}/archive/HEAD.zip`} aria-label="Download source as ZIP">
                <Icon n="download" size={22} />
                <span className="tx"><b>Download ZIP</b><span>Latest source, no git needed</span></span>
                <span className="go"><Icon n="download" size={18} /></span>
              </a>
            </section>
          )}

          {!held && installs.length > 0 && (
            <section className="card pad o3">
              <h2 className="h2" style={{ fontSize: 16, marginBottom: 4 }}>Install from the command line</h2>
              {installs.map((c) => <CopyCommand key={c.cmd} manager={c.manager} cmd={c.cmd} />)}
            </section>
          )}

          {!held && perPlatform.length > 0 && (
            <section className="card pad o3">
              <h2 className="h2" style={{ fontSize: 16, marginBottom: 4 }}>Direct downloads</h2>
              <DownloadRows order={order} rows={rows} />
              {others.length > 0 && (
                <details className="more">
                  <summary>{others.length} more files</summary>
                  {others.slice(0, 30).map((a) => (
                    <a key={a.name} className="dl-row" href={a.url}>
                      <span className="tx"><span style={{ color: "var(--text)" }}>{a.name}</span></span>
                      <span className="sz">{bytes(a.size)}</span>
                    </a>
                  ))}
                </details>
              )}
            </section>
          )}

          {similar.length > 0 && (
            <section className="card sim o5">
              <span className="cap">Similar</span>
              {similar.map((s) => (
                <Link key={s.fullName} href={`/app/${s.owner}/${s.name}`}>
                  <AppIcon icon={s.icon} name={s.name} platform={appPlatform(s)} className="sim-ic" /><span className="n"><span translate="no">{s.name}</span><LicenseShield license={s.license} /></span><small>★ {compact(s.stars)}</small>
                </Link>
              ))}
            </section>
          )}

          {showAds && <SidebarAd key={app.fullName} />}
        </aside>
      </div>
    </>
  );
}
