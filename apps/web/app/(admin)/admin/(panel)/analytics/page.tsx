import { Rank } from "@/components/admin/Rank";
import { DailyChart, Metrics, pickRange, ReportHead, type Metric } from "@/components/admin/Report";
import { TabCard } from "@/components/admin/TabCard";
import { UtmBuilder } from "@/components/admin/UtmBuilder";
import { getSettings } from "@/lib/admin/settings";
import { loadDays, sumRec, type Day } from "@/lib/admin/stats";
import { SITE } from "@/lib/site";
import { PLATFORMS, isPlatform } from "@/lib/platforms";

export const metadata = { title: "Analytics" };
export const dynamic = "force-dynamic";

const BASE = "/admin/analytics";
const SERIES: [id: string, label: string, pick: (d: Day) => number][] = [
  ["views", "Page views", (d) => d.v],
  ["visitors", "Visitors", (d) => d.u.length], // daily uniques, summed
  ["downloads", "Downloads", (d) => d.d],
  ["outbound", "Outbound clicks", (d) => Object.values(d.out).reduce((n, v) => n + v, 0)],
];

export default async function Analytics({ searchParams }: { searchParams: Promise<{ days?: string; m?: string }> }) {
  const sp = await searchParams;
  const days = pickRange(sp.days);
  // the period before is only read for the shorter ranges, to keep storage reads low
  const compare = days <= 30;
  const [all, s] = await Promise.all([loadDays(compare ? days * 2 : days), getSettings()]);
  const data = all.slice(-days);
  const list = data.map((x) => x.d);
  const earlier = compare ? all.slice(0, days).map((x) => x.d) : undefined;
  const add = (ds: Day[], pick: (d: Day) => number) => ds.reduce((n, d) => n + pick(d), 0);

  const metrics: Metric[] = SERIES.map(([id, label, pick]) => ({ id, label, values: list.map(pick), total: add(list, pick), before: earlier && add(earlier, pick) }));
  const metric = metrics.find((m) => m.id === sp.m) ?? metrics[0];
  const [views, , downloads] = metrics.map((m) => m.total);

  const refs = sumRec(list, "refs");
  const search = refs.filter(([k]) => /google|bing|duckduckgo|yahoo|baidu|yandex|ecosia|brave/i.test(k)).reduce((n, [, v]) => n + v, 0);
  const byPlatform = sumRec(list, "dlp").map(([k, v]) => [isPlatform(k) ? PLATFORMS[k].label : "Other", v] as [string, number]);
  const share = (n: number) => (views ? `${((n / views) * 100).toFixed(1)}%` : "—");

  return (
    <>
      <ReportHead title="Analytics" sub={`${share(downloads)} downloads per view · ${share(search)} of views from search engines`} base={BASE} days={days} metric={metric.id} />
      {!s.track && <p className="adm-warn">Built-in analytics is switched off (Integrations).</p>}
      <Metrics metrics={metrics} on={metric.id} base={BASE} days={days} />
      <DailyChart metrics={metrics} on={metric.id} dates={data.map((x) => x.day)} />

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
          { label: "Countries", body: <Rank rows={sumRec(list, "geo")} /> },
          { label: "Devices", body: <Rank rows={sumRec(list, "dev")} /> },
        ]} />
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
