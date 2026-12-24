import type { Metadata } from "next";
import Link from "@/components/Link";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbSchema } from "@/lib/seo";
import { SITE } from "@/lib/site";
import { getSettings } from "@/lib/admin/settings";

export const revalidate = 3600; // admin changes show up at once: the admin actions revalidate
export const metadata: Metadata = { alternates: { canonical: "/privacy" }, description: "What GetFoss collects, which third parties are involved, and how cookies and advertising work.", title: "Privacy policy" };

const ext = (href: string, label: string) => <a href={href} target="_blank" rel="noopener noreferrer">{label}</a>;

export default async function Privacy() {
  const s = await getSettings();
  return (
    <article className="prose">
      <JsonLd data={[{ "@context": "https://schema.org", "@type": "WebPage", name: "Privacy policy", url: abs("/privacy") }, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Privacy", path: "/privacy" }])]} />
      <h1>Privacy policy</h1>
      <p className="lead">GetFoss needs no account. Last updated {SITE.updated}.</p>

      <h2>What we collect</h2>
      <p>Your light/dark choice and whether you dismissed our “star us” prompt or sponsor bar are kept in your own browser (local storage). Like any web server, our hosting provider processes your IP address and browser details to deliver pages and prevent abuse.</p>
      {s.track && <p>We keep anonymous daily statistics: pages viewed, downloads, outbound links, which sponsor button was pressed, search terms, referring sites, country and device type. They use no cookies, we don’t store IP addresses, and visitors who send Do Not Track are skipped.</p>}
      {s.track && <p>The GetFoss app sends anonymous counts: that it was installed, that it was opened (at most once a day), and which release file was downloaded in it, with the app version and Android or iOS. We add a country when our network reports one. These counts carry no account, advertising or device ID, we don’t store IP addresses, and you can switch the counts off in the app’s settings.</p>}
      {(s.ga4 || s.clarity) && (
        <p>We also use {[s.ga4 && "Google Analytics", s.clarity && "Microsoft Clarity (heatmaps and session recordings)"].filter(Boolean).join(" and ")} to understand how the site is used. These services may set cookies, and are not loaded if you send Do Not Track.</p>
      )}

      {s.adsense && (
        <>
          <h2>Advertising</h2>
          <p>GetFoss shows ads through Google AdSense.</p>
          <ul>
            <li>Third-party vendors, including Google, use cookies to serve ads based on your previous visits to this and other websites.</li>
            <li>Google’s use of advertising cookies enables it and its partners to serve ads to you based on your visits here and elsewhere on the internet.</li>
            <li>You can opt out of personalised advertising in {ext("https://adssettings.google.com", "Google Ads Settings")}, or opt out of some other vendors’ cookies at {ext("https://www.aboutads.info/choices/", "aboutads.info")}.</li>
            <li>See {ext("https://policies.google.com/technologies/partner-sites", "how Google uses information from sites that use its services")}.</li>
          </ul>
          <p>Where the law requires consent (for example in the EEA, UK and Switzerland), you are asked before personalised ads are shown.</p>
        </>
      )}

      <h2>Ads in the GetFoss app</h2>
      <p>The GetFoss app shows banner and native ads through Google AdMob. On Android, Meta Audience Network can also bid to show them. The ads software from Google and Meta in the app may collect your IP address, your phone’s advertising ID, device details, and how you interact with ads, to choose and measure ads and to detect invalid traffic. Where the law requires consent, the app asks first, and you can change your answer in the app’s settings. You can delete or reset the advertising ID in your phone’s settings. See {ext("https://policies.google.com/technologies/partner-sites", "how Google uses information from apps that use its services")} and {ext("https://www.facebook.com/privacy/policy/", "Meta’s privacy policy")}.</p>

      <h2>Cookies</h2>
      <p>{s.adsense || s.ga4 || s.clarity ? "The services above may set cookies. You can block or delete them in your browser settings; the site keeps working." : "GetFoss sets no cookies for visitors."}</p>

      <h2>Sponsorships</h2>
      <p>If you sponsor GetFoss, the payment is processed by {ext("https://razorpay.com/privacy/", "Razorpay")}, whose script loads on our Sponsor page, or when you press the pay button there. In the GetFoss app, Razorpay’s software development kit, built into the app, opens the payment screen. Razorpay collects your contact and payment details and may set cookies. It receives the amount and the details you enter, and tells us the order and payment ids, amount, currency, date, status (including a failed attempt and why it failed, or a refund) and payment method type. We also note when a checkout is started. We never see your card, UPI or bank details. The Buy Me a Coffee button image loads from their server on our Sponsor page, and pressing it takes you to their site. They have {ext("https://www.buymeacoffee.com/privacy-policy", "its own privacy policy")}.</p>

      <h2>Security checks</h2>
      <p>To check an app, our servers ask ecosyste.ms for the project’s security advisories and the OpenSSF Scorecard service for its score, naming only the public repository. Opening an app that has not been scanned adds the repository’s name, and nothing about you, to a scan queue. The files are scanned on GitHub Actions. The GetFoss app checks a downloaded file’s fingerprint on your phone.</p>

      <h2>Other third parties</h2>
      <ul>
        <li><b>Google Translate.</b> If you read GetFoss in a language other than English, the text shown on a page, which can include your search words, is sent by our server to Google Translate. Translations are kept in your browser’s local storage, along with your language choice. If you choose another language in the GetFoss app, the app sends the text on screen straight from your phone to Google Translate and keeps the translations on the phone.</li>
        <li><b>ecosyste.ms.</b> For apps and developers beyond our catalog, our servers look them up on ecosyste.ms, sending only the repository or account name.</li>
        <li><b>GitHub.</b> App icons and screenshots load from GitHub and project servers, and Download buttons link straight to files on GitHub. Those services see your request under their own privacy policies.</li>
        <li><b>Linked websites.</b> “Open” and website buttons take you to the project’s own site, which has its own policy.</li>
      </ul>

      <h2>Questions</h2>
      <p>{SITE.email ? <>Write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</> : <>See the <Link href="/contact">Contact page</Link>.</>}</p>
    </article>
  );
}
