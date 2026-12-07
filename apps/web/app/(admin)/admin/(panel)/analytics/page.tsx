import Link from "next/link";
import { UtmBuilder } from "@/components/admin/UtmBuilder";
import { getSettings } from "@/lib/admin/settings";
import { loadDays, sumRec } from "@/lib/admin/stats";
import { SITE } from "@/lib/site";
import { PLATFORMS, isPlatform } from "@/lib/platforms";

export const metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

const RANGES = [7, 30, 90];

function Top({ title, rows, n = 10, link }: { title: string; rows: [string, number][]; n?: number; link?: (k: string) => string }) {
  const max = rows[0]?.[1] ?? 1;
  return (
    <section className="card pad">
      <h2 className="h2">{title}</h2>
      {rows.length === 0 ? <p className="empty">No data yet.</p> : (
        <ul className="adm-rank">
          {rows.slice(0, n).map(([k, v]) => (
            <li key={k}>
              <i style={{ width: `${Math.max(3, (v / max) * 100)}%` }} />
              <span>{link ? <Link href={link(k)} target="_blank">{k}</Link> : k}</span>
              <b>{v.toLocaleString()}</b>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Analytics({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const sp = await searchParams;
  const days = RANGES.includes(Number(sp.days)) ? Number(sp.days) : 30;
  const [data, s] = await Promise.all([loadDays(days), getSettings()]);
  const list = data.map((x) => x.d);
  const views = list.reduce((n, d) => n + d.v, 0);
  const visitors = list.reduce((n, d) => n + d.u.length, 0); // daily uniques, summed
  const outs = sumRec(list, "out").reduce((n, [, v]) => n + v, 0);
  const downloads = list.reduce((n, d) => n + (d.d ?? 0), 0);
  const dmax = Math.max(1, ...list.map((d) => d.d ?? 0));
  const byPlatform = sumRec(list, "dlp").map(([k, v]) => [isPlatform(k) ? PLATFORMS[k].label : "Other", v] as [string, number]);
  const max = Math.max(1, ...list.map((d) => d.v));
  const refs = sumRec(list, "refs");
  const search = refs.filter(([k]) => /google|bing|duckduckgo|yahoo|baidu|yandex|ecosia|brave/i.test(k)).reduce((n, [, v]) => n + v, 0);

  return (
    <>
      <h1 className="adm-h1">Analytics</h1>
      <div className="adm-tabs">
        {RANGES.map((r) => <Link key={r} href={`/admin/analytics?days=${r}`} className={r === days ? "on" : ""}>Last {r} days</Link>)}
      </div>
      {!s.track && <p className="adm-warn">Built-in analytics is switched off (Integrations).</p>}

      <section className="adm-stats">
        <div className="card adm-stat"><b>{views.toLocaleString()}</b><span>Page views</span></div>
        <div className="card adm-stat"><b>{visitors.toLocaleString()}</b><span>Visitors (daily unique)</span></div>
        <div className="card adm-stat"><b>{downloads.toLocaleString()}</b><span>Downloads</span></div>
        <div className="card adm-stat"><b>{views ? `${((downloads / views) * 100).toFixed(1)}%` : "—"}</b><span>Downloads per view</span></div>
        <div className="card adm-stat"><b>{outs.toLocaleString()}</b><span>Outbound clicks</span></div>
        <div className="card adm-stat"><b>{search.toLocaleString()}</b><span>From search engines</span></div>
      </section>

      <section className="card pad">
        <h2 className="h2">Views per day</h2>
        <div className="adm-chart" role="img" aria-label="Page views per day">
          {data.map(({ day, d }) => (
            <div key={day} title={`${day}: ${d.v} views, ${d.u.length} visitors`}><i style={{ height: `${Math.max(2, (d.v / max) * 100)}%` }} /></div>
          ))}
        </div>
        <div className="adm-axis"><span>{data[0].day}</span><span>{data[data.length - 1].day}</span></div>
      </section>

      <section className="card pad">
        <h2 className="h2">Downloads per day</h2>
        <div className="adm-chart dl" role="img" aria-label="Downloads per day">
          {data.map(({ day, d }) => (
            <div key={day} title={`${day}: ${d.d ?? 0} downloads`}><i style={{ height: `${Math.max(2, ((d.d ?? 0) / dmax) * 100)}%` }} /></div>
          ))}
        </div>
        <div className="adm-axis"><span>{data[0].day}</span><span>{data[data.length - 1].day}</span></div>
      </section>

      <div className="adm-cols">
        <Top title="Most downloaded apps" rows={sumRec(list, "dl")} link={(k) => (k.includes("/") ? `/app/${k}` : `https://${k}`)} />
        <Top title="Downloads by platform" rows={byPlatform} />
        <Top title="Downloaded files" rows={sumRec(list, "dlf")} />
        <Top title="Downloads by country" rows={sumRec(list, "dlg")} />
      </div>

      <div className="adm-cols">
        <Top title="Top pages" rows={sumRec(list, "pages")} link={(k) => k} />
        <Top title="Top apps" rows={sumRec(list, "apps")} link={(k) => `/app/${k}`} />
        <Top title="Referrers" rows={refs} />
        <Top title="Campaigns (UTM)" rows={sumRec(list, "utm")} />
        <Top title="Outbound clicks (page → destination)" rows={sumRec(list, "out")} />
        <Top title="Searches on the site" rows={sumRec(list, "q")} />
        <Top title="Countries" rows={sumRec(list, "geo")} />
        <Top title="Devices & browsers" rows={sumRec(list, "dev")} />
      </div>

      <section className="card pad">
        <h2 className="h2">Campaign link builder</h2>
        <p className="adm-hint">Add UTM tags to any link you share. Visits through it are counted under Campaigns above.</p>
        <UtmBuilder base={SITE.url} />
      </section>
      <p className="adm-hint">Cookie-less and anonymous: no IP addresses are stored, bots, Do-Not-Track visitors and admins are skipped. Country needs a CDN header (CloudFront / Cloudflare / Vercel).</p>
    </>
  );
}
