import Link from "next/link";
import { Rank } from "@/components/admin/Rank";
import { byWeekday, DailyChart, Insights, Metrics, pct, per, pickRange, ReportHead, topOf, Weekdays, type Metric } from "@/components/admin/Report";
import { TabCard } from "@/components/admin/TabCard";
import { UtmBuilder } from "@/components/admin/UtmBuilder";
import { getSettings } from "@/lib/admin/settings";
import { loadDays, sumRec, type Day } from "@/lib/admin/stats";
import { SITE } from "@/lib/site";
import { PLATFORMS, isPlatform } from "@/lib/platforms";

export const metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

const BASE = "/admin/analytics";
const total = (r: Record<string, number>) => Object.values(r).reduce((n, v) => n + v, 0);
const SERIES: [id: string, label: string, pick: (d: Day) => number][] = [
  ["views", "Page views", (d) => d.v],
  ["visitors", "Visitors", (d) => d.u.length], // daily uniques, summed
  ["downloads", "Downloads", (d) => d.d],
  ["searches", "Searches", (d) => total(d.q)],
  ["appviews", "App page views", (d) => total(d.apps)],
  ["outbound", "Outbound clicks", (d) => total(d.out)],
];

/** "Mobile · Chrome" rows grouped by one side of the dot. */
const group = (rows: [string, number][], side: 0 | 1) => {
  const o = new Map<string, number>();
  for (const [k, v] of rows) { const g = k.split(" · ")[side] ?? "Other"; o.set(g, (o.get(g) ?? 0) + v); }
  return [...o].sort((a, b) => b[1] - a[1]);
};

export default async function Analytics({ searchParams }: { searchParams: Promise<{ days?: string; m?: string }> }) {
  const sp = await searchParams;
  const days = pickRange(sp.days);
  // the period before is only read for the shorter ranges, to keep storage reads low
  const compare = days <= 30;
  const [all, s] = await Promise.all([loadDays(compare ? days * 2 : days), getSettings()]);
  const data = all.slice(-days);
  const list = data.map((x) => x.d);
  const dates = data.map((x) => x.day);
  const earlier = compare ? all.slice(0, days).map((x) => x.d) : undefined;
  const add = (ds: Day[], pick: (d: Day) => number) => ds.reduce((n, d) => n + pick(d), 0);

  const metrics: Metric[] = SERIES.map(([id, label, pick]) => ({ id, label, values: list.map(pick), total: add(list, pick), before: earlier && add(earlier, pick) }));
  const metric = metrics.find((m) => m.id === sp.m) ?? metrics[0];
  const [views, visitors, downloads, searches] = metrics.map((m) => m.total);

  const refs = sumRec(list, "refs");
  const direct = refs.find(([k]) => k === "(direct)")?.[1] ?? 0;
  const search = refs.filter(([k]) => /google|bing|duckduckgo|yahoo|baidu|yandex|ecosia|brave/i.test(k)).reduce((n, [, v]) => n + v, 0);
  const devices = sumRec(list, "dev");
  const byType = group(devices, 0);
  const mobile = byType.find(([k]) => k === "Mobile")?.[1] ?? 0;
  const geo = sumRec(list, "geo");
  const known = geo.filter(([k]) => k !== "Unknown");
  const byPlatform = sumRec(list, "dlp").map(([k, v]) => [isPlatform(k) ? PLATFORMS[k].label : "Other", v] as [string, number]);
  const busiest = metrics[0].values.reduce((best, v, i) => (v > metrics[0].values[best] ? i : best), 0);

  // views and downloads of the same app side by side
  const dl = new Map(sumRec(list, "dl"));
  const apps = sumRec(list, "apps").slice(0, 10).map(([k, v]) => ({ k, v, d: dl.get(k) ?? 0 }));

  return (
    <>
      <ReportHead title="Analytics" sub={`${days} days to ${dates.at(-1)}. Cookie-less and anonymous.`} base={BASE} days={days} metric={metric.id} />
      {!s.track && <p className="adm-warn">Built-in analytics is switched off (Integrations).</p>}
      <Metrics metrics={metrics} on={metric.id} base={BASE} days={days} />
      <DailyChart metrics={metrics} on={metric.id} dates={dates} />

      <Insights items={[
        { label: "Pages per visitor", value: per(views, visitors), note: "Views divided by daily visitors" },
        { label: "Download rate", value: pct(downloads, views), note: `${downloads.toLocaleString()} downloads from ${views.toLocaleString()} views` },
        { label: "From search engines", value: pct(search, views), note: `${direct ? pct(direct, views) : "0%"} came direct` },
        { label: "Mobile visitors", value: pct(mobile, total(Object.fromEntries(devices))), note: "Phones, by browser type" },
        { label: "Top country", value: topOf(known), note: known[0] ? `${pct(known[0][1], total(Object.fromEntries(geo)))} of views` : "Needs a CDN country header" },
        { label: "Busiest day", value: dates[busiest] && metrics[0].values[busiest] ? new Date(`${dates[busiest]}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }) : "—", note: `${(metrics[0].values[busiest] ?? 0).toLocaleString()} views` },
        { label: "Search use", value: pct(searches, views), note: `${searches.toLocaleString()} searches on the site` },
        { label: "Top app", value: topOf(sumRec(list, "apps")), note: "Most viewed" },
      ]} />

      <div className="adm-cols">
        <TabCard title="Content" tabs={[
          { label: "Pages", body: <Rank rows={sumRec(list, "pages")} link={(k) => k} /> },
          { label: "Apps", body: <Rank rows={sumRec(list, "apps")} link={(k) => `/app/${k}`} /> },
          { label: "Searches", body: <Rank rows={sumRec(list, "q")} /> },
        ]} />
        <TabCard title="Downloads" tabs={[
          { label: "Apps", body: <Rank rows={sumRec(list, "dl")} link={(k) => (k.includes("/") ? `/app/${k}` : `https://${k}`)} /> },
          { label: "Platforms", body: <Rank rows={byPlatform} /> },
          { label: "Files", body: <Rank rows={sumRec(list, "dlf")} /> },
          { label: "Countries", body: <Rank rows={sumRec(list, "dlg")} /> },
        ]} />
        <TabCard title="Traffic" tabs={[
          { label: "Referrers", body: <Rank rows={refs} /> },
          { label: "Campaigns", body: <Rank rows={sumRec(list, "utm")} /> },
          { label: "Outbound", body: <Rank rows={sumRec(list, "out")} /> },
        ]} />
        <TabCard title="Audience" tabs={[
          { label: "Countries", body: <Rank rows={geo} /> },
          { label: "Device type", body: <Rank rows={byType} /> },
          { label: "Browsers", body: <Rank rows={group(devices, 1)} /> },
        ]} />
        <Weekdays title="Page views by weekday" values={byWeekday(dates, metrics[0].values)} />
        <Weekdays title="Downloads by weekday" values={byWeekday(dates, metrics[2].values)} />
      </div>

      <section className="card pad">
        <h2 className="h2">Apps: views and downloads</h2>
        {apps.length === 0 ? <p className="rep-none">Nothing yet.</p> : (
          <div className="rep-scroll">
            <table className="rep-tbl">
              <thead><tr><th>App</th><th className="n">Views</th><th className="n">Downloads</th><th className="n">Rate</th></tr></thead>
              <tbody>
                {apps.map((a) => (
                  <tr key={a.k}>
                    <td><Link href={`/app/${a.k}`} target="_blank">{a.k}</Link></td>
                    <td className="n">{a.v.toLocaleString()}</td>
                    <td className="n">{a.d.toLocaleString()}</td>
                    <td className="n">{pct(a.d, a.v)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="rep-note">Rate is downloads per view of the app’s page. Downloads started elsewhere (lists, search) count too, so it can pass 100%.</p>
      </section>

      <section className="card pad">
        <h2 className="h2">Campaign link builder</h2>
        <p className="adm-hint">Add UTM tags to any link you share. Visits through it are counted under Campaigns above.</p>
        <UtmBuilder base={SITE.url} />
      </section>
      <p className="adm-hint">No IP addresses are stored; bots, Do-Not-Track visitors and admins are skipped. Visitors are counted per day, so a person who returns on two days counts twice. Country needs a CDN header (CloudFront / Cloudflare / Vercel).</p>
    </>
  );
}
