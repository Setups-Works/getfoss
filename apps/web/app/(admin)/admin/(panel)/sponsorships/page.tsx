import { Rank } from "@/components/admin/Rank";
import { getPayments, received, statusOf, type Payment, type PaymentStatus } from "@/lib/admin/payments";
import { getSettings } from "@/lib/admin/settings";
import { dayKey, loadDays, sumRec } from "@/lib/admin/stats";

export const metadata = { title: "Sponsorships" };
export const dynamic = "force-dynamic";

const money = (amount: number, currency: string) => new Intl.NumberFormat("en-IN", { style: "currency", currency }).format(amount / 100);

const STATUS: Record<PaymentStatus, string> = {
  initiated: "Started, not paid",
  failed: "Failed",
  authorized: "Authorized, not captured",
  captured: "Paid",
  refunded: "Refunded",
  disputed: "Disputed",
};

/** Totals are kept apart per currency: adding rupees to dollars would mean nothing. */
function totals(list: Payment[]) {
  const by = new Map<string, number>();
  for (const p of list) by.set(p.currency, (by.get(p.currency) ?? 0) + received(p));
  return [...by].map(([c, v]) => money(v, c)).join(" + ") || "—";
}

export default async function Sponsorships() {
  const [days, payments, s] = await Promise.all([loadDays(30), getPayments(), getSettings()]);
  const list = days.map((x) => x.d);
  const views = list.reduce((n, d) => n + (d.pages["/sponsor"] ?? 0), 0);
  const clicks = sumRec(list, "sp");
  const clicked = clicks.reduce((n, [, v]) => n + v, 0);
  const recent = payments.filter((p) => p.at.slice(0, 10) >= dayKey(new Date(Date.now() - 29 * 86_400_000)));
  const paid = (l: Payment[]) => l.filter((p) => received(p) > 0).length;
  const statuses = (Object.keys(STATUS) as PaymentStatus[])
    .map((k): [string, number] => [STATUS[k], recent.filter((p) => statusOf(p) === k).length])
    .filter(([, n]) => n > 0);
  const latest = [...payments].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 20);

  return (
    <>
      <h1 className="adm-h1">Sponsorships <span>last 30 days</span></h1>
      {!s.track && <p className="adm-warn">Built-in analytics is switched off (Integrations), so visits and clicks are not counted.</p>}
      {!process.env.RAZORPAY_WEBHOOK_SECRET && <p className="adm-warn">Payments are not being recorded. Set RAZORPAY_WEBHOOK_SECRET and add the webhook <code>/api/sponsor/webhook</code> in Razorpay.</p>}
      <section className="card pad rep-total" aria-label="Totals">
        <div><span>Sponsor page views</span><b>{views.toLocaleString()}</b><small>Visits to /sponsor.</small></div>
        <div><span>Button clicks</span><b>{clicked.toLocaleString()}</b><small>{views ? `${Math.round((clicked / views) * 100)} clicks per 100 views.` : "No views yet."}</small></div>
        <div><span>Received, 30 days</span><b>{totals(recent)}</b><small>{paid(recent)} payments.</small></div>
        <div><span>Received, all time</span><b>{totals(payments)}</b><small>{paid(payments)} payments.</small></div>
      </section>

      <section className="card pad">
        <h2 className="h2">Clicks by button</h2>
        <Rank rows={clicks} />
      </section>

      <section className="card pad">
        <h2 className="h2">Payments by status</h2>
        <Rank rows={statuses} />
      </section>

      <section className="card pad">
        <h2 className="h2">Latest payments</h2>
        {latest.length === 0 && <p className="empty">None recorded yet.</p>}
        <ul className="rep-rank rep-wrap">
          {latest.map((p) => (
            <li key={p.id}>
              <span>
                {p.at.slice(0, 10)} · {p.id} · {STATUS[statusOf(p)]}
                {p.method && ` · ${p.method}`}
                {p.refunded ? ` · ${money(p.refunded, p.currency)} returned` : ""}
                {p.reason && ` · ${p.reason}`}
              </span>
              <b>{money(p.amount, p.currency)}</b>
            </li>
          ))}
        </ul>
      </section>
      <p className="adm-hint">Totals are captured payments on your Razorpay account less refunds, before fees; disputed ones are left out. For events other than captured payments, tick them on the webhook in Razorpay: payment.authorized, payment.failed, payment.captured, order.paid, refund.created, refund.processed, refund.failed and payment.dispute.*. Buy Me a Coffee payments are not included: see <a href="https://studio.buymeacoffee.com/dashboard" target="_blank" rel="noreferrer">its dashboard</a>. Signed-in admins and visitors who send Do Not Track are not counted.</p>
    </>
  );
}
