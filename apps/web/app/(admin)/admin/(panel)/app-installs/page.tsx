import { Rank } from "@/components/admin/Rank";
import { byWeekday, DailyChart, Insights, Metrics, pct, per, pickRange, ReportHead, topOf, Weekdays, type Metric } from "@/components/admin/Report";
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
const sum = (rows: [string, number][]) => rows.reduce((n, [, v]) => n + v, 0);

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
  const dates = data.map((x) => x.day);
  const earlier = compare ? all.slice(0, days).map((x) => x.d) : undefined;
  const add = (ds: Day[], pick: (d: Day) => number) => ds.reduce((n, d) => n + pick(d), 0);
  const metrics: Metric[] = SERIES.map(([id, label, pick]) => ({ id, label, values: list.map(pick), total: add(list, pick), before: earlier && add(earlier, pick) }));
  const metric = metrics.find((m) => m.id === sp.m) ?? metrics[0];
  const [installs, opened, inApp] = metrics.map((m) => m.total);
  const apk = releases?.reduce((n, r) => n + r.count, 0);

  const versions = sumRec(list, "av");
  const systems = sumRec(list, "aos");
  const countries = sumRec(list, "ag");
  const appDl = sumRec(list, "adl");
  const newest = releases?.[0];

  return (
    <>
      <ReportHead title="App installs" sub={`The GetFoss Android app · ${days} days to ${dates.at(-1)}`} base={BASE} days={days} metric={metric.id} />
      {!s.track && <p className="adm-warn">Built-in analytics is switched off (Integrations), so the app’s counts are ignored.</p>}

      <section className="card pad rep-total" aria-label="All time">
        <div>
          <span>Total installs</span>
          <b>{total.toLocaleString()}</b>
          <small>Counted by the app since v1.0.2.</small>
        </div>
        <div>
          <span>Total app downloads</span>
          <b>{apk === undefined ? "—" : apk.toLocaleString()}</b>
          <small>{apk === undefined ? "GitHub did not answer. Reload to try again." : "All releases, counted by GitHub. Includes updates."}</small>
        </div>
        <div>
          <span>Newest release</span>
          <b>{newest?.tag ?? "—"}</b>
          <small>{newest ? `${newest.count.toLocaleString()} downloads so far.` : "No release found."}</small>
        </div>
      </section>

      <Metrics metrics={metrics} on={metric.id} base={BASE} days={days} />
      <DailyChart metrics={metrics} on={metric.id} dates={dates} empty="No counts yet. They appear once phones run a version of GetFoss that sends them, with the counts left on." />

      <Insights items={[
        { label: "Installs per day", value: per(installs, days), note: `${installs.toLocaleString()} in ${days} days` },
        { label: "Opens per install", value: per(opened, installs), note: "Phones opening vs new installs" },
        { label: "In-app downloads per open", value: per(inApp, opened), note: `${inApp.toLocaleString()} downloads` },
        { label: "Top version", value: topOf(versions), note: versions[0] ? `${pct(versions[0][1], sum(versions))} of opens` : "No opens yet" },
        { label: "Top Android", value: topOf(systems), note: systems[0] ? `${pct(systems[0][1], sum(systems))} of opens` : "No opens yet" },
        { label: "Top country", value: topOf(countries.filter(([k]) => k !== "Unknown")), note: "Of new installs" },
        { label: "Most downloaded app", value: topOf(appDl), note: appDl[0] ? `${appDl[0][1].toLocaleString()} downloads in the app` : "None yet" },
        { label: "GitHub vs. installs", value: apk === undefined ? "—" : per(apk, total), note: "Downloads per counted install: updates and reinstalls" },
      ]} />

      <div className="adm-cols">
        <TabCard title="Downloads" tabs={[
          { label: "Apps in GetFoss", body: <Rank rows={appDl} link={(k) => `/app/${k}`} /> },
          { label: "GetFoss releases", body: <Rank rows={(releases ?? []).map((r) => [r.tag, r.count] as [string, number])} /> },
        ]} />
        <TabCard title="Phones" tabs={[
          { label: "Versions", body: <Rank rows={versions} /> },
          { label: "Systems", body: <Rank rows={systems} /> },
          { label: "Countries", body: <Rank rows={countries} /> },
        ]} />
        <Weekdays title="Installs by weekday" values={byWeekday(dates, metrics[0].values)} />
        <Weekdays title="Opens by weekday" values={byWeekday(dates, metrics[1].values)} />
      </div>
      <p className="adm-hint">The app sends counts without any identifier, so these are estimates: reinstalling counts again, and people can switch the counts off. Installs are counted from the first app version that sends them. GitHub’s number includes updates.</p>
    </>
  );
}
