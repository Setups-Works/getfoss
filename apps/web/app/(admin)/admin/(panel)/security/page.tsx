import Link from "next/link";
import { addBlock, reviewFlag } from "../../actions";
import { getOverrides } from "@/lib/admin/data";
import { getDone, getFlagged, getQueue, scannerConfigured } from "@/lib/scans";
import { ago } from "@/lib/format";

export const metadata = { title: "Security" };

export default async function SecurityReview() {
  const [o, flagged, queue, done] = await Promise.all([getOverrides(), getFlagged(), getQueue(), getDone()]);
  const blocked = new Set(o.blockedRepos.map((r) => r.toLowerCase()));
  const rows = Object.values(flagged)
    .map((f) => ({ ...f, held: f.files.some((x) => !o.allowedFiles.includes(x.sha256)), blocked: blocked.has(f.repo.toLowerCase()) }))
    .sort((a, b) => Number(b.held && !b.blocked) - Number(a.held && !a.blocked));
  const scans = Object.values(done).map(([, at]) => at).sort((a, b) => a - b);
  const last = scans.length ? new Date(scans[scans.length - 1] * 1000).toISOString() : "";
  return (
    <>
      <h1 className="adm-h1">Security <span>{rows.filter((r) => r.held && !r.blocked).length} to review</span></h1>
      {!scannerConfigured() && <p className="adm-warn">Scanning is off. Set ADMIN_SCAN_SECRET (32+ characters) here and the same value as the GitHub Actions secret SCAN_SECRET.</p>}
      <p className="adm-hint">{scans.length} apps scanned{last ? `, last ${ago(last).toLowerCase()}` : ""} · {queue.length} waiting. A flagged app stays listed with its downloads withheld until you decide.</p>
      <section className="card adm-table">
        {rows.length === 0 && <p className="empty" style={{ margin: 16 }}>Nothing flagged.</p>}
        {rows.map((r) => (
          <div className="adm-row" key={r.repo}>
            <div className="adm-main-cell">
              <Link href={`/app/${r.repo}`} target="_blank" className="adm-name">{r.repo}</Link>
              <span className="adm-sub">{r.blocked ? "Blocked" : r.held ? "Downloads held" : "Released as a false positive"}</span>
              {r.files.map((f) => (
                <span className="adm-sub scan-file" key={f.sha256}>
                  <b>{f.threat}</b> in {f.name} ({f.tag}) · <a className="link" href={`https://www.virustotal.com/gui/file/${f.sha256}`} target="_blank" rel="noreferrer">second opinion ↗</a>
                </span>
              ))}
            </div>
            <div className="adm-acts">
              <form action={reviewFlag}>
                <input type="hidden" name="app" value={r.repo} />
                <button className="btn-2" name="decision" value={r.held ? "release" : "hold"} type="submit">{r.held ? "False positive" : "Hold again"}</button>
              </form>
              {!r.blocked && (
                <form action={addBlock}>
                  <input type="hidden" name="kind" value="repo" />
                  <input type="hidden" name="value" value={r.repo} />
                  <button className="btn-dl" type="submit">Block app</button>
                </form>
              )}
            </div>
          </div>
        ))}
      </section>
    </>
  );
}
