import Link from "next/link";
import { SponsorForm } from "@/components/admin/SponsorForm";
import { removeSponsor } from "../../actions";
import { getOverrides } from "@/lib/admin/data";

export const metadata = { title: "Sponsored listings" };
export const dynamic = "force-dynamic";

export default async function Sponsors() {
  const o = await getOverrides();
  const t = new Date().toISOString().slice(0, 10);
  const status = (s: { start: string; end: string }) => (s.end < t ? "expired" : s.start > t ? "scheduled" : "live");
  const list = [...o.sponsors].sort((a, b) => (status(a) === "expired" ? 1 : 0) - (status(b) === "expired" ? 1 : 0) || a.end.localeCompare(b.end));
  const live = list.filter((s) => status(s) === "live").length;
  return (
    <>
      <h1 className="adm-h1">Sponsored listings <span>{live} live</span></h1>
      <p className="adm-hint">Developers pay to feature their app. While a listing is live the app appears first on its platform pages and in a “Sponsored” row on the home page, always with a visible <b>Sponsored</b> label. Only open-source apps from the catalog (or added by hand) can be sponsored.</p>

      <section className="card pad">
        <h2 className="h2">New sponsored listing</h2>
        <SponsorForm />
      </section>

      <div className="card adm-table">
        {list.length === 0 && <p className="empty">No sponsored listings yet.</p>}
        {list.map((s) => {
          const st = status(s);
          return (
            <div key={s.id} className="adm-row">
              <div className="adm-main-cell">
                <Link href={`/app/${s.repo}`} target="_blank" className="adm-name">{s.repo}</Link>
                <span className="adm-sub">{s.sponsor} · {s.start} → {s.end}{s.amount ? ` · ${s.amount}` : ""}</span>
                {s.note && <span className="adm-sub">{s.note}</span>}
                <span className="adm-badges"><i className={st === "live" ? "live" : st === "scheduled" ? "ok" : "warn"}>{st === "live" ? "Live" : st === "scheduled" ? "Scheduled" : "Expired"}</i></span>
              </div>
              <div className="adm-acts">
                <form action={removeSponsor}><input type="hidden" name="id" value={s.id} /><button className="btn-2" type="submit">{st === "expired" ? "Delete" : "End now"}</button></form>
              </div>
            </div>
          );
        })}
      </div>
      <p className="adm-hint">Changes reach the public pages within about an hour (they are cached); they take effect immediately for new visitors after the next refresh.</p>
    </>
  );
}
