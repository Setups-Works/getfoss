import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { ToTop } from "@/components/ToTop";
import { MobileNav } from "@/components/MobileNav";
import { JsonLd } from "@/components/JsonLd";
import { siteSchema } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { Analytics } from "@/components/Analytics";
import { StarPrompt } from "@/components/StarPrompt";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <JsonLd data={siteSchema()} />
      <Sidebar />
      <main className="wrap">
        <Header repo={SITE.repo || undefined} />
        {children}
      </main>
      <MobileNav />
      <ToTop />
      <Analytics />
      {SITE.repo && <StarPrompt repo={SITE.repo} />}
    </>
  );
}
