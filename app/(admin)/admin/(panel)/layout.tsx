import Link from "next/link";
import { logout } from "../actions";
import { requireAdmin } from "@/lib/admin/auth";
import { AdminNav } from "@/components/admin/AdminNav";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function Panel({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  return (
    <div className="adm-shell">
      <aside className="adm-side">
        <Link href="/admin" className="adm-brand">{SITE.name}<span>admin</span></Link>
        <AdminNav />
        <div className="adm-foot">
          <Link href="/" target="_blank" className="link">View site ↗</Link>
          <form action={logout}><button type="submit" className="btn-2">Sign out</button></form>
        </div>
      </aside>
      <main className="adm-main">{children}</main>
    </div>
  );
}
