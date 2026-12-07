import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { ToTop } from "@/components/ToTop";
import { MobileNav } from "@/components/MobileNav";
import { JsonLd } from "@/components/JsonLd";
import { siteSchema } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { loadRepo } from "@/lib/repo";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // this project's own star count for the header button (cached; the button still shows if GitHub is busy)
  const [owner, name] = SITE.repo.replace(/^https?:\/\/github\.com\//, "").split("/");
  const stars = owner && name ? await loadRepo(owner, name).then((r) => r.app.stars).catch(() => null) : null;
  return (
    <>
      <JsonLd data={siteSchema()} />
      <Sidebar />
      <main className="wrap">
        <Header repo={SITE.repo || undefined} stars={stars} />
        {children}
      </main>
      <MobileNav />
      <ToTop />
    </>
  );
}
