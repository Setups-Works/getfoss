import { IntegrationsForm } from "@/components/admin/IntegrationsForm";
import { getSettings } from "@/lib/admin/settings";
import { SITE } from "@/lib/site";

export const metadata = { title: "Integrations" };
export const dynamic = "force-dynamic";

const ext = (href: string, label: string) => <a href={href} target="_blank" rel="noopener noreferrer">{label} ↗</a>;

export default async function Integrations() {
  const s = await getSettings();
  const local = /localhost|127\.0\.0\.1/.test(SITE.url);
  const st = (on: boolean) => <span className={`adm-pill ${on ? "on" : ""}`}>{on ? "Connected" : "Not set"}</span>;
  return (
    <>
      <h1 className="adm-h1">Integrations</h1>
      {local && <p className="adm-warn">NEXT_PUBLIC_SITE_URL is {SITE.url}. Set it to your real domain so sitemaps, canonical links and Search Console use the right address.</p>}
      <div className="adm-cols">
        <section className="card pad">
          <h2 className="h2">Tracking &amp; verification</h2>
          <IntegrationsForm s={s} />
        </section>
        <section className="card pad">
          <h2 className="h2">Status</h2>
          <dl className="spec">
            <dt>Built-in analytics</dt><dd>{st(s.track)}</dd>
            <dt>Google Analytics</dt><dd>{st(!!s.ga4)}</dd>
            <dt>Microsoft Clarity</dt><dd>{st(!!s.clarity)}</dd>
            <dt>Google AdSense</dt><dd>{st(!!s.adsense)}</dd>
            <dt>Search Console</dt><dd>{st(!!s.googleVerify)}</dd>
            <dt>Bing Webmaster</dt><dd>{st(!!s.bingVerify)}</dd>
          </dl>
          <h2 className="h2" style={{ marginTop: 20 }}>Search Console checklist</h2>
          <ol className="adm-steps">
            <li>Add your site as a <b>URL prefix</b> property and choose <b>HTML tag</b>; paste the tag on the left and Save.</li>
            <li>Click Verify in Search Console.</li>
            <li>Under <b>Sitemaps</b> submit <code>{SITE.url}/sitemap.xml</code>.</li>
            <li>Use <b>URL inspection</b> → Request indexing for new pages.</li>
          </ol>
          <h2 className="h2" style={{ marginTop: 20 }}>AdSense checklist</h2>
          <ol className="adm-steps">
            <li>Paste your publisher id on the left and Save, then check {ext(`${SITE.url}/ads.txt`, "ads.txt")}.</li>
            <li>In AdSense add the site and request review.</li>
            <li>Under <b>Privacy &amp; messaging</b> publish the European (GDPR) and US state messages.</li>
            <li>Turn on <b>Auto ads</b>, and exclude the areas around download buttons so ads can’t be mistaken for them.</li>
          </ol>
          <p className="adm-hint">Quick links: {ext("https://search.google.com/search-console", "Search Console")} · {ext("https://www.bing.com/webmasters", "Bing Webmaster")} · {ext("https://analytics.google.com", "Google Analytics")} · {ext("https://clarity.microsoft.com", "Clarity")}</p>
          <p className="adm-hint">Also published: {ext(`${SITE.url}/sitemap.xml`, "sitemap.xml")} · {ext(`${SITE.url}/robots.txt`, "robots.txt")} · {ext(`${SITE.url}/llms.txt`, "llms.txt")}</p>
          <p className="adm-hint">Google Analytics and Clarity are skipped for visitors who send Do Not Track. If you have visitors in the EU/UK, add a consent banner before enabling them.</p>
        </section>
      </div>
    </>
  );
}
