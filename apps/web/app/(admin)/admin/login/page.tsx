import { LoginForm } from "@/components/admin/LoginForm";
import { adminEnabled } from "@/lib/admin/auth";
import { SITE } from "@/lib/site";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  return (
    <main className="adm-login">
      <section className="card pad">
        <h1 className="h2">{SITE.name} admin</h1>
        {adminEnabled() ? <LoginForm /> : (
          <p className="check-msg bad">Admin is disabled. Set <code>ADMIN_PASSWORD</code> and a random <code>ADMIN_SESSION_SECRET</code> (32+ characters, e.g. <code>openssl rand -hex 32</code>) in the server’s environment, then reload.</p>
        )}
      </section>
    </main>
  );
}
