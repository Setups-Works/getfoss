import Link from "next/link";
import { decideSubmission } from "../../actions";
import { getSubmissions } from "@/lib/admin/data";
import { ago } from "@/lib/format";

export const metadata = { title: "Submissions" };

export default async function Submissions() {
  const all = (await getSubmissions()).slice().reverse();
  const pending = all.filter((s) => s.status === "pending");
  const done = all.filter((s) => s.status !== "pending").slice(0, 30);
  return (
    <>
      <h1 className="adm-h1">Submissions <span>{pending.length} pending</span></h1>
      <section className="card adm-table">
        {pending.length === 0 && <p className="empty" style={{ margin: 16 }}>No pending submissions. Visitors send them from the Submit page.</p>}
        {pending.map((s) => (
          <div className="adm-row" key={s.id}>
            <div className="adm-main-cell">
              <Link href={`https://github.com/${s.fullName}`} target="_blank" className="adm-name">{s.fullName}</Link>
              <span className="adm-sub">★ {s.stars} · {s.license || "no license"} · {ago(s.at)}</span>
            </div>
            <form action={decideSubmission} className="adm-acts">
              <input type="hidden" name="id" value={s.id} />
              <button className="btn-dl" name="decision" value="approve" type="submit">Approve &amp; list</button>
              <button className="btn-2" name="decision" value="reject" type="submit">Reject</button>
            </form>
          </div>
        ))}
      </section>
      {done.length > 0 && (
        <section className="card pad" style={{ marginTop: 16 }}>
          <h2 className="h2">Decided</h2>
          <ul className="adm-log">
            {done.map((s) => <li key={s.id}><b>{s.status}</b><span>{s.fullName}</span><time>{s.decidedAt ? ago(s.decidedAt) : ""}</time></li>)}
          </ul>
        </section>
      )}
    </>
  );
}
