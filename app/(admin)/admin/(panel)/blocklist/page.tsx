import { addBlock, removeBlock } from "../../actions";
import { getOverrides } from "@/lib/admin/data";

export const metadata = { title: "Blocklist" };

function Block({ kind, title, hint, items }: { kind: "repo" | "owner"; title: string; hint: string; items: string[] }) {
  return (
    <section className="card pad">
      <h2 className="h2">{title}</h2>
      <p className="adm-hint">{hint}</p>
      <form action={addBlock} className="check-form">
        <input type="hidden" name="kind" value={kind} />
        <input name="value" placeholder={kind === "repo" ? "owner/repository" : "github-username"} aria-label={title} autoComplete="off" spellCheck={false} required />
        <button type="submit">Block</button>
      </form>
      {items.length === 0 ? <p className="empty" style={{ marginTop: 12 }}>Nothing blocked.</p> : (
        <ul className="adm-chips">
          {items.map((v) => (
            <li key={v}>
              <span>{v}</span>
              <form action={removeBlock}><input type="hidden" name="kind" value={kind} /><input type="hidden" name="value" value={v} /><button type="submit" aria-label={`Unblock ${v}`}>✕</button></form>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function Blocklist() {
  const o = await getOverrides();
  return (
    <>
      <h1 className="adm-h1">Blocklist</h1>
      <p className="adm-hint">Blocked repos and developers disappear everywhere: lists, search, suggestions, sitemap, and their pages return “not found”.</p>
      <div className="adm-cols">
        <Block kind="repo" title="Blocked repositories" hint="One repo at a time." items={o.blockedRepos} />
        <Block kind="owner" title="Blocked developers" hint="Blocks every repo of that user or organisation." items={o.blockedOwners} />
      </div>
    </>
  );
}
