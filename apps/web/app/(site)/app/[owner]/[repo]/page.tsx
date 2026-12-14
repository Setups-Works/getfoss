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
import { headers } from "next/headers";
import { SITE } from "@/lib/site";
import { PLATFORMS, PLATFORM_ORDER, type PlatformId } from "@/lib/platforms";
import { ago, bytes, compact, isRecent } from "@/lib/format";

export const dynamic = "force-dynamic";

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
    // repos with no license/release stay reachable but aren't pushed into the index
    robots: app.license || SITE.products.some((r) => r.toLowerCase() === app.fullName.toLowerCase()) ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", url: path, title: `${app.name}${where}`, description, images: ["/og.png"] },
    twitter: { card: "summary_large_image", title: `${app.name}${where}`, description },
  };
}

/** Which platform to put first: ?p= from the page you came from, else the visitor's own OS. */
function wantedPlatform(p: string | undefined, ua: string): PlatformId | undefined {
  if (p && (PLATFORM_ORDER as string[]).includes(p)) return p as PlatformId;
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  if (/windows/i.test(ua)) return "windows";
  if (/mac os x|macintosh/i.test(ua)) return "macos";
  if (/linux|x11|cros/i.test(ua)) return "linux";
  return undefined;
}

export default async function AppPage({ params, searchParams }: { params: Promise<{ owner: string; repo: string }>; searchParams: Promise<{ p?: string }> }) {
  const { owner, repo } = await params;
  const want = wantedPlatform((await searchParams).p, (await headers()).get("user-agent") ?? "");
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

  // one direct download per platform
  const perPlatform: { p: PlatformId; a: Asset }[] = [];
  if (release) {
    for (const p of PLATFORM_ORDER) {
      if (p === "web") continue;
      const a = pickAsset(release.assets, p);
      if (a) perPlatform.push({ p, a });
    }
    // the platform you came from (or your OS) goes first and becomes the big Download button
    const i = perPlatform.findIndex((x) => x.p === want);
    if (i > 0) perPlatform.unshift(...perPlatform.splice(i, 1));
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

  const schemaPlats = perPlatform.length ? perPlatform.map((x) => x.p) : platformList(app);
  return (
    <>
      <JsonLd
        data={[
          appSchema(app, { platforms: schemaPlats, release, icon, downloadUrl: held ? undefined : primary?.a.url }),
          breadcrumbSchema([{ name: "Home", path: "/" }, { name: schemaPlats[0] ? PLATFORMS[schemaPlats[0]].label : "Apps", path: schemaPlats[0] ? `/platform/${schemaPlats[0]}` : "/" }, { name: app.name, path: `/app/${app.owner}/${app.name}` }]),
        ]}
      />
      {app.license && adsAllowed(app) && <AdSense />}
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span>/</span><Link href={`/developer/${app.owner}`}>{app.owner}</Link><span>/</span><span className="cur" translate="no">{app.name}</span>
      </nav>
      <div className="detail">
        <div className="col">
          <article className="card hcard o1">
            <div className="band" style={!icon && platform ? { background: PLATFORM_BG[platform], opacity: 0.35 } : undefined}>{icon && /* eslint-disable-next-line @next/next/no-img-element */ <img src={icon} alt="" />}</div>
            <BackButton />
            {isRecent(app.pushedAt) && <span className="badge-up">UPDATED</span>}
            <AppIcon icon={icon} name={app.name} platform={platform} className="big-ic" />
            <div className="acts">
              <ShareButton title={app.name} />
              <a href={app.url} target="_blank" rel="noreferrer" aria-label="View on GitHub"><Icon n="github" /></a>
              {app.homepage && <a href={app.homepage} target="_blank" rel="noreferrer" aria-label="Website"><Icon n="external" /></a>}
            </div>
            <div className="meta">
              <span><Icon n="star" filled />{compact(app.stars)}</span>
              <span><Icon n="fork" />{compact(app.forks)}</span>
              <span><Icon n="clock" />{ago(app.pushedAt)}</span>
            </div>
            <h1><span translate="no">{app.name}</span> <LicenseShield license={app.license} size={24} /></h1>
            <p className="desc">{app.description || "No description provided."}</p>
            <div className="tags">{app.topics.slice(0, 10).map((t) => <Link key={t} href={`/search?q=${t}`} rel="nofollow" prefetch={false}>{t}</Link>)}</div>
          </article>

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
              <dt>License</dt><dd>{app.license ? `Free · Open source (${app.license})` : "No license specified"}</dd>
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
            ) : primary?.p === "android" ? (
              <ApkLink className="btn-dl" repo={app.fullName} url={primary.a.url}>
                <Icon n="download" size={20} />Download for {PLATFORMS.android.label} ({bytes(primary.a.size)})
              </ApkLink>
            ) : primary ? (
              <a className="btn-dl" href={primary.a.url}>
                <Icon n="download" size={20} />Download for {PLATFORMS[primary.p].label} ({bytes(primary.a.size)})
              </a>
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
            <div className="safe"><Icon n="shield" size={22} /><span>{app.license ? `Open source · license ${app.license}` : "Public repository · no license file"}</span></div>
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
              {perPlatform.map(({ p, a }) => {
                const row = (
                  <>
                    <Icon n={p} size={22} />
                    <span className="tx"><b>{PLATFORMS[p].label}</b><span translate="no">{a.name}</span></span>
                    <span className="sz">{bytes(a.size)}</span>
                    <span className="go"><Icon n="download" size={18} /></span>
                  </>
                );
                const link = { className: "dl-row", "aria-label": `Download for ${PLATFORMS[p].label}` };
                return p === "android"
                  ? <ApkLink key={p} repo={app.fullName} url={a.url} {...link}>{row}</ApkLink>
                  : <a key={p} href={a.url} {...link}>{row}</a>;
              })}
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

          {app.license && adsAllowed(app) && <SidebarAd key={app.fullName} />}
        </aside>
      </div>
    </>
  );
}
