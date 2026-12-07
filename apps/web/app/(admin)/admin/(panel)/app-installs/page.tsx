import { Rank } from "@/components/admin/Rank";
import { DailyChart, Metrics, pickRange, ReportHead, type Metric } from "@/components/admin/Report";
import { TabCard } from "@/components/admin/TabCard";
import { getSettings } from "@/lib/admin/settings";
import { loadDays, sumRec, totalInstalls, type Day } from "@/lib/admin/stats";
import { getApkDownloads } from "@/lib/github";
import { SITE } from "@/lib/site";

export const metadata = { title: "App installs" };
export const dynamic = "force-dynamic";

const BASE = "/admin/app-installs";
const SERIES: [id: string, label: string, pick: (d: Day) => number][] = [
  ["installs", "New installs", (d) => d.ai],
  ["opened", "Phones opening it", (d) => d.ao],
  ["downloads", "Downloads in the app", (d) => d.ad],
];

export default async function AppInstalls({ searchParams }: { searchParams: Promise<{ days?: string; m?: string }> }) {
  const sp = await searchParams;
  const days = pickRange(sp.days);
  const compare = days <= 30;
  const [owner, repo] = new URL(SITE.repo).pathname.slice(1).split("/");
  // loadDays first: it writes anything still waiting, which the total includes
  const all = await loadDays(compare ? days * 2 : days);
  const [total, s, releases] = await Promise.all([totalInstalls(), getSettings(), getApkDownloads(owner, repo).catch(() => null)]);
  const data = all.slice(-days);
  const list = data.map((x) => x.d);
  const earlier = compare ? all.slice(0, days).map((x) => x.d) : undefined;
  const add = (ds: Day[], pick: (d: Day) => number) => ds.reduce((n, d) => n + pick(d), 0);
  const metrics: Metric[] = SERIES.map(([id, label, pick]) => ({ id, label, values: list.map(pick), total: add(list, pick), before: earlier && add(earlier, pick) }));
  const metric = metrics.find((m) => m.id === sp.m) ?? metrics[0];
  const apk = releases?.reduce((n, r) => n + r.count, 0);

  return (
    <>
      <ReportHead title="App installs" sub="The GetFoss Android app" base={BASE} days={days} metric={metric.id} />
      {!s.track && <p className="adm-warn">Built-in analytics is switched off (Integrations), so the app’s counts are ignored.</p>}
      <section className="card pad rep-total" aria-label="All time">
        <div>
          <span>Total app downloads</span>
          <b>{apk === undefined ? "—" : apk.toLocaleString()}</b>
          <small>{apk === undefined ? "GitHub did not answer. Reload to try again." : "All releases, counted by GitHub. Includes updates."}</small>
        </div>
        <div>
          <span>Total installs</span>
          <b>{total.toLocaleString()}</b>
          <small>Counted by the app since v1.0.2.</small>
        </div>
      </section>
      <Metrics metrics={metrics} on={metric.id} base={BASE} days={days} />
      <DailyChart metrics={metrics} on={metric.id} dates={data.map((x) => x.day)} empty="No counts yet. They appear once phones run a version of GetFoss that sends them, with the counts left on." />

      <div className="adm-cols">
        <TabCard title="Downloads" tabs={[
          { label: "Apps in GetFoss", body: <Rank rows={sumRec(list, "adl")} link={(k) => `/app/${k}`} /> },
          { label: "GetFoss releases", body: <Rank rows={(releases ?? []).map((r) => [r.tag, r.count] as [string, number])} /> },
        ]} />
        <TabCard title="Phones" tabs={[
          { label: "Versions", body: <Rank rows={sumRec(list, "av")} /> },
          { label: "Systems", body: <Rank rows={sumRec(list, "aos")} /> },
          { label: "Countries", body: <Rank rows={sumRec(list, "ag")} /> },
        ]} />
      </div>
      <p className="adm-hint">The app sends counts without any identifier, so these are estimates: reinstalling counts again, and people can switch the counts off. Installs are counted from the first app version that sends them. GitHub’s number includes updates.</p>
    </>
  );
}
