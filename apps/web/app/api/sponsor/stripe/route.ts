import { after, NextResponse } from "next/server";
import { savePayment } from "@/lib/admin/payments";
import { allow, tooMany } from "@/lib/ratelimit";
import { SITE } from "@/lib/site";
import { createCheckout, stripeKey } from "@/lib/stripe";
import { CURRENCIES, isCurrency } from "@getfoss/shared/sponsor";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });
const clip = (s: unknown, n: number) => (typeof s === "string" ? s.trim().slice(0, n) : "");

/** Starts a Stripe Checkout and answers with its address; the browser goes there to pay. */
export async function POST(req: Request) {
  if (!allow(req, "sponsor", 10, 600_000)) return tooMany();
  if (!stripeKey()) return fail("Card payments aren’t set up yet.", 503);

  const b = await req.json().catch(() => null);
  const currency: unknown = b?.currency;
  if (!isCurrency(currency)) return fail("Choose a currency.", 400);
  const c = CURRENCIES[currency];
  const amount = Number(b.amount);
  if (!Number.isFinite(amount) || amount < c.min || amount > c.max)
    return fail(`Enter an amount from ${c.symbol}${c.min} to ${c.symbol}${c.max.toLocaleString("en-US")}.`, 400);

  try {
    const s = await createCheckout(Math.round(amount * 100), currency, SITE.url, { purpose: "GetFoss sponsorship", name: clip(b.name, 60), message: clip(b.message, 200) });
    // same as the Razorpay order: recorded after the reply, so a slow database can't hold up checkout
    after(() => savePayment({ id: s.id, order: s.id, at: new Date().toISOString(), amount: s.amount_total, currency: s.currency.toUpperCase(), status: "initiated" }).catch(console.error));
    return NextResponse.json({ ok: true, url: s.url });
  } catch (e) {
    console.error(e);
    return fail("Couldn’t start the payment. Try again, or pick another currency.", 502);
  }
}
