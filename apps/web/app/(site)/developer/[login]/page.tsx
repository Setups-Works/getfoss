import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "@/components/Link";
import { Grid } from "@/components/AppTile";
import { Icon } from "@/components/Icon";
import { GhError } from "@/lib/github";
import { loadDeveloper, loadDeveloperRepos } from "@/lib/repo";
import { catalogByOwner, isBlocked } from "@/lib/catalog";
import { compact } from "@/lib/format";
import { Busy } from "@/components/Busy";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbSchema, ORG_ID } from "@/lib/seo";

export const revalidate = 3600; // built once and kept for an hour; the admin actions revalidate it sooner
// no page is built ahead of time: each is built on its first visit, then kept (a route without this always runs per request)
export const generateStaticParams = () => [];

export async function generateMetadata({ params }: { params: Promise<{ login: string }> }): Promise<Metadata> {
  const { login } = await params;
  await ensureRuntime();
  const dev = !isBlocked(`${login}/x`) && /^[\w.-]+$/.test(login) ? await loadDeveloper(login).catch(() => null) : null;
  if (!dev) return { title: "Developer not found", robots: { index: false } };
  const description = (dev.bio ? `${dev.bio.replace(/\s+/g, " ").slice(0, 150)} ` : "") + `Open-source apps and repositories by ${dev.name || dev.login}, free to download on GetFoss.`;
  return {
    title: `${dev.name || dev.login} (@${dev.login}): open-source apps`,
    description,
    alternates: { canonical: `/developer/${dev.login}` },
    // profiles with fewer than two listed apps mostly repeat the app page: reachable, but kept out of the index
    ...(catalogByOwner(dev.login).length >= 2 ? {} : { robots: { index: false, follow: true } }),
    openGraph: { type: "profile", url: `/developer/${dev.login}`, title: `${dev.name || dev.login}: open-source apps`, description, images: dev.avatar ? [dev.avatar] : undefined },
  };
}

export default async function DeveloperPage({ params }: { params: Promise<{ login: string }> }) {
  const { login } = await params;
  await ensureRuntime();
  if (!/^[\w.-]+$/.test(login) || isBlocked(`${login}/x`)) notFound();
  let dev;
  try {
    dev = await loadDeveloper(login);
  } catch (e) {
    if (e instanceof GhError && !e.missing) return <Busy what={`@${login}`} />;
    notFound();
  }

  const apps = catalogByOwner(dev.login);
  const have = new Set(apps.map((a) => a.fullName));
  // ONE GraphQL request returns every repo with its latest release; REST is only the fallback.
  const all = await loadDeveloperRepos(dev.login);
  const found = all.filter((r) => !have.has(r.fullName) && !isBlocked(r.fullName));
  // owner avatars: a README lookup per repository is more requests than a free Worker may make
  const repos = found.map((r) => ({ ...r, icon: r.avatar }));

  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "ProfilePage",
            url: abs(`/developer/${dev.login}`),
            mainEntity: {
              "@type": dev.type === "Organization" ? "Organization" : "Person",
              name: dev.name || dev.login,
              alternateName: dev.login,
              url: abs(`/developer/${dev.login}`),
              image: dev.avatar,
              description: dev.bio || undefined,
              sameAs: [dev.url, ...(dev.blog ? [/^https?:/i.test(dev.blog) ? dev.blog : `https://${dev.blog}`] : [])],
            },
            isPartOf: { "@id": ORG_ID },
          },
          breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Developers", path: "/" }, { name: dev.login, path: `/developer/${dev.login}` }]),
        ]}
      />
      <nav className="crumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><span>Developers</span><span>/</span><span className="cur">{dev.login}</span></nav>

      <section className="card dev-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={dev.avatar} alt="" className="dev-big" />
        <div className="dev-info">
          <h1>{dev.name}</h1>
          <span className="dev-sub">@{dev.login} · {dev.type === "Organization" ? "Organization" : "Developer"}</span>
          {dev.bio && <p>{dev.bio}</p>}
          <div className="meta" style={{ padding: 0, marginTop: 8 }}>
            <span><Icon n="repo" />{compact(dev.publicRepos)} repos</span>
            {dev.followers > 0 && <span><Icon n="people" />{compact(dev.followers)} followers</span>}
          </div>
        </div>
        <div className="acts" style={{ padding: 0, minHeight: 0 }}>
          <a href={dev.url} target="_blank" rel="noreferrer" aria-label="GitHub profile"><Icon n="github" /></a>
          {dev.blog && <a href={/^https?:/i.test(dev.blog) ? dev.blog : `https://${dev.blog}`} target="_blank" rel="noreferrer" aria-label="Website"><Icon n="external" /></a>}
        </div>
      </section>

      {apps.length > 0 && (
        <section className="sec">
          <div className="sec-h"><h2>Apps on GetFoss</h2><span style={{ fontSize: 14 }}>{apps.length}</span></div>
          <Grid apps={apps} />
        </section>
      )}
      <section className="sec">
        <div className="sec-h"><h2>{apps.length ? "More repositories" : "Repositories"}</h2></div>
        <Grid apps={repos} empty="No public open-source repositories found." />
      </section>
    </>
  );
}
