import type { Metadata } from "next";
import Link from "@/components/Link";
import { JsonLd } from "@/components/JsonLd";
import { abs, breadcrumbSchema } from "@/lib/seo";
import { SITE } from "@/lib/site";

export const metadata: Metadata = { alternates: { canonical: "/refund" }, description: "Cancellation, refund and delivery policy for GetFoss sponsorships.", title: "Cancellation and refund policy" };

export default function Refund() {
  return (
    <article className="prose">
      <JsonLd data={[{ "@context": "https://schema.org", "@type": "WebPage", name: "Cancellation and refund policy", url: abs("/refund") }, breadcrumbSchema([{ name: "Home", path: "/" }, { name: "Refunds", path: "/refund" }])]} />
      <h1>Cancellation and refund policy</h1>
      <p className="lead">This covers sponsorship payments made to Setups Works through Razorpay on GetFoss. Support sent on Buy Me a Coffee, including monthly support, is managed there under its terms. Last updated {SITE.updated}.</p>

      <h2>Cancellation</h2>
      <p>A sponsorship is a single payment, not a subscription, so there is nothing to cancel afterwards. You can close the payment window at any time before paying and nothing is charged.</p>

      <h2>Refunds</h2>
      <p>Sponsorships are voluntary and non-refundable, except for a payment that was charged twice, was for a wrong amount by mistake, or was made without your permission.</p>
      <p>Ask within 7 days of the payment, with the Razorpay payment id, the amount and the date. An approved refund goes back to the original payment method and usually arrives in 5 to 7 business days, depending on your bank.</p>

      <h2>Failed payments</h2>
      <p>If money left your account but the payment failed, it is normally returned automatically within 5 to 7 business days. If it isn’t, contact us.</p>

      <h2>Delivery and shipping</h2>
      <p>Nothing is shipped. A sponsorship is confirmed on screen as soon as the payment succeeds.</p>

      <h2>Contact</h2>
      <p>{SITE.email ? <>Write to <a href={`mailto:${SITE.email}`}>{SITE.email}</a>.</> : <>See the <Link href="/contact">Contact page</Link>.</>}</p>
    </article>
  );
}
