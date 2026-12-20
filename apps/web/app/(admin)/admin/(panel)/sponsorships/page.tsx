import { Rank } from "@/components/admin/Rank";
import { byWeekday, DailyChart, Funnel, Insights, Metrics, pct, pickRange, ReportHead, Weekdays, type Metric } from "@/components/admin/Report";
import { getPayments, received, statusOf, type Payment, type PaymentStatus } from "@/lib/admin/payments";
import { getSettings } from "@/lib/admin/settings";
import { loadDays, sumRec, type Day } from "@/lib/admin/stats";

export const metadata = { title: "Sponsorships" };
export const dynamic = "force-dynamic";

const BASE = "/admin/sponsorships";
const money = (amount: number, currency: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount / 100);
const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`;

const STATUS: Record<PaymentStatus, { label: string; tone: "ok" | "warn" | "bad" | "" }> = {
  initiated: { label: "Started, not paid", tone: "" },
  failed: { label: "Failed", tone: "bad" },
  authorized: { label: "Authorized, not captured", tone: "warn" },
  captured: { label: "Paid", tone: "ok" },
  refunded: { label: "Refunded", tone: "warn" },
  disputed: { label: "Disputed", tone: "bad" },
};

/** Received per currency, biggest first. Totals are kept apart per currency: adding rupees to dollars would mean nothing. */
function totals(list: Payment[]) {
  const by = new Map<string, number>();
  for (const p of list) by.set(p.currency, (by.get(p.currency) ?? 0) + received(p));
  return [...by].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
}

function Money({ title, list }: { title: string; list: Payment[] }) {
  const t = totals(list);
  const n = list.filter((p) => received(p) > 0).length;
  return (
    <div className="card pad">
      <span>{title}</span>
      {t.length ? <ul>{t.map(([c, v]) => <li key={c}>{money(v, c)}</li>)}</ul> : <ul><li className="none">Nothing yet</li></ul>}
      <small>{plural(n, "payment")}{n ? ` · average ${totals(list).map(([c, v]) => money(Math.round(v / list.filter((p) => p.currency === c && received(p) > 0).length), c)).join(" / ")}` : ""}</small>
    </div>
  );
}

export default async function Sponsorships({ searchParams }: { searchParams: Promise<{ days?: string; m?: string }> }) {
  const sp = await searchParams;
  const days = pickRange(sp.days);
  const compare = days <= 30;
  const [all, payments, s] = await Promise.all([loadDays(compare ? days * 2 : days), getPayments(), getSettings()]);
  const data = all.slice(-days);
  const list = data.map((x) => x.d);
  const dates = data.map((x) => x.day);
  const earlier = compare ? all.slice(0, days).map((x) => x.d) : undefined;

  const between = (from: string, to: string) => payments.filter((p) => p.at.slice(0, 10) >= from && p.at.slice(0, 10) <= to);
  const recent = between(dates[0], dates.at(-1)!);
  const before = compare ? between(all[0].day, all[days - 1].day) : undefined;
  const dayOf = (ps: Payment[], day: string, paid: boolean) => ps.filter((p) => p.at.slice(0, 10) === day && (!paid || received(p) > 0)).length;

  const SERIES: [id: string, label: string, pick: (d: Day) => number][] = [
    ["views", "Sponsor page views", (d) => d.pages["/sponsor"] ?? 0],
    ["clicks", "Button clicks", (d) => Object.values(d.sp).reduce((n, v) => n + v, 0)],
  ];
  const add = (ds: Day[], pick: (d: Day) => number) => ds.reduce((n, d) => n + pick(d), 0);
  const metrics: Metric[] = [
    ...SERIES.map(([id, label, pick]) => ({ id, label, values: list.map(pick), total: add(list, pick), before: earlier && add(earlier, pick) })),
    { id: "started", label: "Payments started", values: dates.map((d) => dayOf(recent, d, false)), total: recent.length, before: before?.length },
    { id: "paid", label: "Paid", values: dates.map((d) => dayOf(recent, d, true)), total: recent.filter((p) => received(p) > 0).length, before: before?.filter((p) => received(p) > 0).length },
  ];
  const metric = metrics.find((m) => m.id === sp.m) ?? metrics[0];
  const [views, clicked, started, paid] = metrics.map((m) => m.total);

  const clicks = sumRec(list, "sp");
  const statuses = (Object.keys(STATUS) as PaymentStatus[])
    .map((k): [string, number] => [STATUS[k].label, recent.filter((p) => statusOf(p) === k).length])
    .filter(([, n]) => n > 0);
  const methods = Object.entries(recent.filter((p) => received(p) > 0 && p.method).reduce<Record<string, number>>((o, p) => ({ ...o, [p.method!]: (o[p.method!] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const currencies = Object.entries(recent.filter((p) => received(p) > 0).reduce<Record<string, number>>((o, p) => ({ ...o, [p.currency]: (o[p.currency] ?? 0) + 1 }), {})).sort((a, b) => b[1] - a[1]);
  const unpaid = recent.filter((p) => statusOf(p) === "initiated").length;
  const failed = recent.filter((p) => statusOf(p) === "failed").length;
  const latest = [...payments].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 25);

  return (
    <>
      <ReportHead title="Sponsorships" sub={`${days} days to ${dates.at(-1)}`} base={BASE} days={days} metric={metric.id} />
      {!s.track && <p className="adm-warn">Built-in analytics is switched off (Integrations), so visits and clicks are not counted.</p>}
      {!!process.env.STRIPE_SECRET_KEY && !process.env.STRIPE_WEBHOOK_SECRET && <p className="adm-warn">Stripe payments are not being recorded. Set STRIPE_WEBHOOK_SECRET and add the webhook <code>/api/sponsor/stripe-webhook</code> in Stripe.</p>}
      {!process.env.RAZORPAY_WEBHOOK_SECRET && <p className="adm-warn">Payments are not being recorded. Set RAZORPAY_WEBHOOK_SECRET and add the webhook <code>/api/sponsor/webhook</code> in Razorpay.</p>}

      <section className="rep-money" aria-label="Money received">
        <Money title={`Received, ${days} days`} list={recent} />
        <Money title="Received, all time" list={payments} />
      </section>

      <Metrics metrics={metrics} on={metric.id} base={BASE} days={days} />
      <DailyChart metrics={metrics} on={metric.id} dates={dates} />

      <Insights items={[
        { label: "Clicks per 100 views", value: views ? String(Math.round((clicked / views) * 100)) : "—", note: "Sponsor page visitors who pressed a button" },
        { label: "Paid per 100 views", value: views ? ((paid / views) * 100).toFixed(1) : "—", note: "Payments received per sponsor page view" },
        { label: "Checkout completion", value: pct(paid, started), note: `${plural(paid, "payment")} of ${plural(started, "checkout")}` },
        { label: "Left unpaid", value: String(unpaid), note: "Opened checkout, then closed it" },
        { label: "Failed", value: String(failed), note: failed ? "Card or UPI declined" : "None reported" },
      ]} />

      <div className="adm-cols">
        <section className="card pad rep-card">
          <h2 className="h2">Sponsor funnel</h2>
          <Funnel steps={[
            { label: "Viewed the sponsor page", value: views, note: "Visits to /sponsor" },
            { label: "Pressed a button", value: clicked },
            { label: "Started a payment", value: started },
            { label: "Paid", value: paid },
          ]} />
        </section>
        <section className="card pad rep-card">
          <h2 className="h2">Clicks by button</h2>
          <Rank rows={clicks} />
          <h2 className="h2" style={{ marginTop: 20 }}>Payments by status</h2>
          <Rank rows={statuses} />
          {unpaid > 0 && <p className="rep-note">“Started, not paid” means checkout was opened and never finished. Neither Razorpay nor Stripe sends an event for that, so these stay as they are.</p>}
        </section>
        <section className="card pad rep-card">
          <h2 className="h2">Paid, by payment method</h2>
          <Rank rows={methods} />
          <h2 className="h2" style={{ marginTop: 20 }}>Paid, by currency</h2>
          <Rank rows={currencies} />
        </section>
        <Weekdays title="Sponsor page views by weekday" values={byWeekday(dates, metrics[0].values)} />
      </div>

      <section className="card pad">
        <h2 className="h2">Latest payments</h2>
        {latest.length === 0 && <p className="rep-none">None recorded yet.</p>}
        {latest.length > 0 && (
          <div className="rep-scroll">
            <table className="rep-tbl">
              <thead><tr><th>Date</th><th>Status</th><th>Id</th><th className="n">Amount</th></tr></thead>
              <tbody>
                {latest.map((p) => {
                  const st = STATUS[statusOf(p)];
                  return (
                    <tr key={p.id}>
                      <td>{p.at.slice(0, 10)}</td>
                      <td>
                        <span className={`rep-pill ${st.tone}`}>{st.label}</span>
                        {(p.method || p.refunded || p.reason) && (
                          <small>
                            {[p.method, p.refunded ? `${money(p.refunded, p.currency)} returned` : "", p.reason].filter(Boolean).join(" · ")}
                          </small>
                        )}
                      </td>
                      <td><code>{p.id}</code></td>
                      <td className="n"><b>{money(p.amount, p.currency)}</b></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="adm-hint">Totals are captured payments on your Razorpay and Stripe accounts (Stripe ids start with pi_ or cs_) less refunds, before fees; disputed ones are left out. For events other than captured payments, tick them on the webhook in Razorpay: payment.authorized, payment.failed, payment.captured, order.paid, refund.created, refund.processed, refund.failed and payment.dispute.*. Buy Me a Coffee payments are not included: see <a href="https://studio.buymeacoffee.com/dashboard" target="_blank" rel="noreferrer">its dashboard</a>. Signed-in admins and visitors who send Do Not Track are not counted.</p>
    </>
  );
}
