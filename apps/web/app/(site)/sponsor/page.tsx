import type { Metadata } from "next";
import { headers } from "next/headers";
import { JsonLd } from "@/components/JsonLd";
import Link from "@/components/Link";
import { RazorpayButton } from "@/components/RazorpayButton";
import { SponsorForm } from "@/components/SponsorForm";
import { razorpayKeys } from "@/lib/razorpay";
import { abs, breadcrumbSchema } from "@/lib/seo";

export const dynamic = "force-dynamic"; // the default currency follows the visitor's country
export const metadata: Metadata = { alternates: { canonical: "/sponsor" }, description: "Sponsor the server and web hosting of GetFoss, the free directory of open-source apps, with a one-time payment.", title: "Sponsor" };

export default async function Sponsor() {
  const h = await headers();
  const country = (h.get("cf-ipcountry") || h.get("x-vercel-ip-country") || h.get("cloudfront-viewer-country") || "").toUpperCase();
  return (
    <article className="prose sponsor-page">
      <JsonLd data={[{ "@context": "https://schema.org", "@type": "WebPage", name: "Sponsor GetFoss", url: abs("/sponsor") }, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Sponsor", path: "/sponsor" }])]} />
      <h1>Sponsor GetFoss</h1>
      <p className="lead">GetFoss is free and open source. Your sponsorship is used only for the server and web hosting that keep this website running.</p>
      <div className="sponsor-cols">
        <section>
          <h2>Choose a currency and amount</h2>
          <div data-sponsor="Amount form">
            <SponsorForm country={country} ready={!!razorpayKeys()} />
          </div>
        </section>

        <section>
          <h2>Or pay with a button</h2>
          <div className="card pad sponsor">
            <p>Press a button, choose your amount and pay securely.</p>
            <div className="sponsor-buttons">
              <div data-sponsor="Razorpay button">
                <RazorpayButton id="pl_UBzgLjUwljktJD" />
              </div>
              <div data-sponsor="Buy Me a Coffee">
                <a className="sponsor-bmc" href="https://www.buymeacoffee.com/getfoss" target="_blank" rel="noopener noreferrer">
                  {/* Buy Me a Coffee's own button, drawn by their server */}
                  <img src="https://img.buymeacoffee.com/button-api/?text=Buy%20me%20a%20coffee&emoji=&slug=getfoss&button_colour=FFDD00&font_colour=000000&font_family=Cookie&outline_colour=000000&coffee_colour=ffffff" alt="Buy me a coffee" height={40} />
                </a>
              </div>
            </div>
            <p className="sponsor-fine">GetFoss never sees your card, UPI or bank details. <Link href="/refund">Refund policy</Link></p>
          </div>

          <aside className="sponsor-usage">
            <p><em>Urgent</em>Our free server limit is almost used up. The site may go offline soon.</p>
            <dl>
              <div><dt>Processor time</dt><dd>3h 18m of 4h</dd><meter min={0} max={240} value={198} aria-label="Processor time used" /></div>
              <div><dt>Origin transfer</dt><dd>6.48 of 10 GB</dd><meter min={0} max={10} value={6.48} aria-label="Origin transfer used" /></div>
            </dl>
            <small>As of 14 December 2026 · <a href="/sponsor-usage.png" target="_blank" rel="noopener">See screenshot</a></small>
          </aside>
        </section>
      </div>

      <div className="sponsor-about">
        <h2>Where your money goes</h2>
        <p>Sponsorships are spent only on the server and web hosting for GetFoss. They are not used for anything else.</p>

        <h2>Good to know</h2>
        <ul>
          <li>Payments made here are single payments. On Buy Me a Coffee you can also choose to support monthly, and cancel it there.</li>
          <li>GetFoss stays free for everyone. Sponsoring does not buy a product, a feature or a listing.</li>
          <li>GetFoss is run by Setups Works. Questions? <Link href="/contact">Contact us</Link>.</li>
        </ul>
      </div>
    </article>
  );
}
