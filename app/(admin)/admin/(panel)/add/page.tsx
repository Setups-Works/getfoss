import Link from "next/link";
import { AddForm } from "@/components/admin/AddForm";
import { AppIcon } from "@/components/AppIcon";
import { removeExtra } from "../../actions";
import { getExtras } from "@/lib/admin/data";
import { appPlatform } from "@/lib/icon";

export const metadata = { title: "Add app" };

export default async function Add() {
  const extras = await getExtras();
  return (
    <>
      <h1 className="adm-h1">Add an app by hand</h1>
      <section className="card pad">
        <p className="adm-hint">Lists any public GitHub repository, with or without a license or enough stars. The latest release files, icon, install commands and screenshots are fetched now.</p>
        <AddForm />
      </section>
      <section className="card adm-table" style={{ marginTop: 16 }}>
        <h2 className="h2" style={{ padding: "20px 24px 0" }}>Added by hand ({extras.length})</h2>
        {extras.length === 0 && <p className="empty" style={{ margin: 16 }}>No apps added yet.</p>}
        {extras.map((a) => (
          <div className="adm-row" key={a.fullName}>
            <AppIcon icon={a.icon} name={a.name} platform={appPlatform(a)} className="adm-ic" />
            <div className="adm-main-cell">
              <Link href={`/app/${a.owner}/${a.name}`} target="_blank" className="adm-name">{a.fullName}</Link>
              <span className="adm-sub">{a.version ?? "no release"} · ★ {a.stars}</span>
            </div>
            <form action={removeExtra}><input type="hidden" name="app" value={a.fullName} /><button className="btn-2" type="submit">Remove</button></form>
          </div>
        ))}
      </section>
    </>
  );
}
