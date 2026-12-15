import Link from "next/link";

/** The pieces of an admin report: header with range, metric tiles, one daily chart. */
export const RANGES = [7, 30, 90];
export const pickRange = (v?: string) => (RANGES.includes(Number(v)) ? Number(v) : 30);

const day = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function ReportHead({ title, sub, base, days, metric }: { title: string; sub: string; base: string; days: number; metric: string }) {
  return (
    <header className="rep-head">
      <div>
        <h1 className="adm-h1">{title}</h1>
        <p>{sub}</p>
      </div>
      <nav className="rep-seg" aria-label="Time range">
        {RANGES.map((r) => <Link key={r} href={`${base}?days=${r}&m=${metric}`} scroll={false} aria-current={r === days ? "page" : undefined}>{r} days</Link>)}
      </nav>
    </header>
  );
}

export interface Metric {
  id: string;
  label: string;
  values: number[]; // one per day, oldest first
  total: number;
  /** the same total for the period before, when it was loaded */
  before?: number;
}

function Change({ now, before }: { now: number; before?: number }) {
  if (before === undefined) return null;
  if (!before) return <small>No earlier data</small>;
  const pct = Math.round(((now - before) / before) * 100);
  if (!pct) return <small>No change</small>;
  return <small className={pct > 0 ? "up" : "down"}>{pct > 0 ? "▲" : "▼"} {Math.abs(pct)}% vs previous</small>;
}

/** A share as "12.5%", or a dash when there is nothing to divide by. */
export const pct = (n: number, of: number) => (of ? `${((n / of) * 100).toFixed(1)}%` : "—");
/** A plain ratio such as pages per visitor. */
export const per = (n: number, of: number) => (of ? (n / of).toLocaleString(undefined, { maximumFractionDigits: 1 }) : "—");

/** The shape of a metric over the period, drawn behind the number of its tile. */
function Spark({ values }: { values: number[] }) {
  const max = Math.max(...values, 0);
  if (values.length < 2 || !max) return null;
  const points = values.map((v, i) => `${((i / (values.length - 1)) * 100).toFixed(1)},${(28 - 2 - (v / max) * 24).toFixed(1)}`).join(" ");
  return (
    <svg className="rep-spark" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">
      <polyline points={points} fill="none" stroke="currentColor" strokeWidth="1.8" vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Tiles that choose what the chart shows. */
export function Metrics({ metrics, on, base, days }: { metrics: Metric[]; on: string; base: string; days: number }) {
  return (
    <nav className="rep-metrics" aria-label="Metric shown in the chart">
      {metrics.map((m) => (
        <Link key={m.id} href={`${base}?days=${days}&m=${m.id}`} scroll={false} className="card" aria-current={m.id === on ? "true" : undefined}>
          <span>{m.label}</span>
          <b>{m.total.toLocaleString()}</b>
          <Change now={m.total} before={m.before} />
          <Spark values={m.values} />
        </Link>
      ))}
    </nav>
  );
}

/** A round number at or above the largest value, divisible by 2 for the middle gridline. */
function ceiling(max: number) {
  if (max <= 4) return 4;
  const unit = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((k) => k * unit).find((v) => v >= max)!;
}

export function DailyChart({ metrics, on, dates: range, empty = "Nothing was counted in this period." }: { metrics: Metric[]; on: string; dates: string[]; empty?: string }) {
  // the chart starts at the first day anything was counted, not at the start of the range
  const first = range.findIndex((_, i) => metrics.some((m) => m.values[i] > 0));
  const from = first < 0 ? range.length - 1 : first;
  const chosen = metrics.find((m) => m.id === on)!;
  const metric = { ...chosen, values: chosen.values.slice(from) };
  const dates = range.slice(from);
  const peak = Math.max(0, ...metric.values);
  const top = ceiling(peak);
  const n = metric.values.length;
  // a grid with no bars reads as a broken chart
  if (!peak)
    return (
      <section className="card pad">
        <h2 className="h2">{metric.label} per day</h2>
        <p className="rep-none">{empty}</p>
      </section>
    );
  return (
    <section className="card pad">
      <div className="rep-title">
        <h2 className="h2">{metric.label} per day</h2>
        <span>Peak {peak.toLocaleString()} · average {(metric.total / n).toLocaleString(undefined, { maximumFractionDigits: 1 })}</span>
      </div>
      <div className="rep-plot">
        <div className="rep-y" aria-hidden="true"><span>{top.toLocaleString()}</span><span>{(top / 2).toLocaleString()}</span><span>0</span></div>
        <div className="rep-bars">
          {metric.values.map((v, i) => (
            <div key={dates[i]} tabIndex={0} aria-label={`${day(dates[i])}: ${v}`} className={i < n / 4 ? "first" : i >= (n * 3) / 4 ? "last" : undefined}>
              {v > 0 && <i style={{ height: `${(v / top) * 100}%` }} />}
              <span role="tooltip"><b>{v.toLocaleString()}</b> {day(dates[i])}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rep-x" aria-hidden="true"><span>{day(dates[0])}</span>{n > 2 && <span>{day(dates[Math.floor((n - 1) / 2)])}</span>}{n > 1 && <span>{day(dates[n - 1])}</span>}</div>
      <details className="rep-table">
        <summary>Show as a table</summary>
        <table>
          <thead><tr><th>Day</th><th>{metric.label}</th></tr></thead>
          <tbody>{dates.map((d, i) => <tr key={d}><td>{day(d)}</td><td>{metric.values[i].toLocaleString()}</td></tr>).reverse()}</tbody>
        </table>
      </details>
    </section>
  );
}

/** Numbers worked out from the others: rates, shares, bests. */
export function Insights({ items }: { items: { label: string; value: string; note?: string }[] }) {
  return (
    <section className="rep-ins" aria-label="Highlights">
      {items.map((i) => (
        <div key={i.label} className="card">
          <span>{i.label}</span>
          <b title={i.value}>{i.value}</b>
          {i.note && <small>{i.note}</small>}
        </div>
      ))}
    </section>
  );
}

/** Each step as a bar of the first one, with how many carried on from the step before. */
export function Funnel({ steps }: { steps: { label: string; value: number; note?: string }[] }) {
  const top = Math.max(1, steps[0]?.value ?? 0);
  return (
    <ol className="rep-funnel">
      {steps.map((s, i) => (
        <li key={s.label}>
          <div><span>{s.label}</span><b>{s.value.toLocaleString()}</b></div>
          <div className="bar"><i style={{ width: s.value ? `${Math.max(1.5, (s.value / top) * 100)}%` : 0 }} /></div>
          <small>{i === 0 ? s.note : `${pct(s.value, steps[i - 1].value)} of the step before${s.note ? ` · ${s.note}` : ""}`}</small>
        </li>
      ))}
    </ol>
  );
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Totals per day of the week from a daily series (dates are YYYY-MM-DD, UTC). */
export function byWeekday(dates: string[], values: number[]) {
  const out = Array<number>(7).fill(0);
  dates.forEach((d, i) => { out[(new Date(`${d}T00:00:00Z`).getUTCDay() + 6) % 7] += values[i] ?? 0; });
  return out;
}

/** Seven columns, one per day of the week; the busiest is highlighted. */
export function Weekdays({ values, title }: { values: number[]; title: string }) {
  const max = Math.max(...values, 0);
  return (
    <section className="card pad rep-card">
      <h2 className="h2">{title}</h2>
      {max ? (
        <div className="rep-week">
          {values.map((v, i) => (
            <div key={WEEK[i]} className={v === max ? "peak" : undefined}>
              <b>{v.toLocaleString()}</b>
              <span><i style={{ height: `${(v / max) * 100}%` }} /></span>
              <small>{WEEK[i]}</small>
            </div>
          ))}
        </div>
      ) : <p className="rep-none">Nothing yet.</p>}
    </section>
  );
}

/** The biggest entry of a ranked list as text. */
export const topOf = (rows: [string, number][]) => rows[0]?.[0] ?? "—";
