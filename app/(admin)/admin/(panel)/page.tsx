import Link from "next/link";
import { IngestButton } from "@/components/admin/IngestButton";
import { catalogDate, catalogEverything, catalogReady } from "@/lib/catalog";
import { getAudit, getOverrides, getSubmissions } from "@/lib/admin/data";
import { ensureRuntime, runtime } from "@/lib/admin/runtime";
import { githubLimits } from "@/lib/admin/ops";
import { weakPassword } from "@/lib/admin/auth";
import { store } from "@/lib/admin/store";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";
import { ago } from "@/lib/format";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  await ensureRuntime();
  const [limits, o, subs, log] = await Promise.all([githubLimits(), getOverrides(), getSubmissions(), getAudit()]);
  const all = catalogEverything();
  const pending = subs.filter((s) => s.status === "pending").length;
  const extras = runtime().extras.length;
  const warnings: string[] = [];
  if (weakPassword()) warnings.push("ADMIN_PASSWORD is shorter than 12 characters. Use a long random password (e.g. openssl rand -base64 24).");
  if (!process.env.ADMIN_SESSION_SECRET) warnings.push("ADMIN_SESSION_SECRET is not set: sessions are signed with a key derived from the password. Set a long random value in production.");
  if (store.kind === "file" && process.env.NODE_ENV === "production") warnings.push("Admin data is stored in a local file. On serverless hosting (Amplify, Vercel) it won’t persist: set DDB_TABLE to use DynamoDB.");
  if (!catalogReady) warnings.push("The catalog is empty. Run the ingest job.");

  return (
    <>
      <h1 className="adm-h1">Dashboard</h1>
      {warnings.map((w) => <p key={w} className="adm-warn">{w}</p>)}

      <section className="adm-stats">
        <div className="card adm-stat"><b>{all.length}</b><span>Total apps</span></div>
        {PLATFORM_ORDER.map((id) => (
          <div key={id} className="card adm-stat"><b>{all.filter((a) => a.downloads?.[id]).length}</b><span>{PLATFORMS[id].label}</span></div>
        ))}
        <div className="card adm-stat"><b>{o.featured.length}</b><span>Featured</span></div>
        <div className="card adm-stat"><b>{o.hidden.length}</b><span>Hidden</span></div>
        <div className="card adm-stat"><b>{extras}</b><span>Added by hand</span></div>
        <div className="card adm-stat"><b>{o.blockedRepos.length + o.blockedOwners.length}</b><span>Blocked</span></div>
        <Link href="/admin/submissions" className="card adm-stat link-card"><b>{pending}</b><span>Pending submissions</span></Link>
      </section>

      <div className="adm-cols">
        <section className="card pad">
          <h2 className="h2">Catalog</h2>
          <dl className="spec">
            <dt>Last ingest</dt><dd>{catalogDate ? `${new Date(catalogDate).toUTCString()} (${ago(catalogDate)})` : "never"}</dd>
            <dt>Admin storage</dt><dd>{store.kind === "dynamodb" ? `DynamoDB (${process.env.DDB_TABLE})` : "Local file (.data/admin.json)"}</dd>
          </dl>
          <IngestButton />
        </section>

        <section className="card pad">
          <h2 className="h2">GitHub API allowance</h2>
          {limits ? (
            limits.map((l) => (
              <div key={l.name} className="adm-limit">
                <div><b>{l.name}</b><span>{l.remaining.toLocaleString()} / {l.limit.toLocaleString()} left · resets {ago(l.reset).includes("ago") ? "now" : new Date(l.reset).toLocaleTimeString()}</span></div>
                <div className="adm-bar"><i style={{ width: `${Math.max(2, (l.remaining / l.limit) * 100)}%` }} /></div>
              </div>
            ))
          ) : <p className="empty">Couldn’t read the GitHub limits.</p>}
        </section>
      </div>

      <section className="card pad">
        <h2 className="h2">Recent activity</h2>
        {log.length ? (
          <ul className="adm-log">
            {log.slice(0, 15).map((e, i) => <li key={i}><b>{e.action}</b>{e.target && <span>{e.target}</span>}{e.by && <span>by {e.by}</span>}<time>{ago(e.at)}</time></li>)}
          </ul>
        ) : <p className="empty">Nothing yet.</p>}
      </section>
    </>
  );
}
