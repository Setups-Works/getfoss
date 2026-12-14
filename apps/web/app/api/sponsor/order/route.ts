import { after, NextResponse } from "next/server";
import { savePayment } from "@/lib/admin/payments";
import { allow, tooMany } from "@/lib/ratelimit";
import { createOrder, razorpayKeys } from "@/lib/razorpay";
import { CURRENCIES, isCurrency } from "@getfoss/shared/sponsor";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ ok: false, error }, { status });
const clip = (s: unknown, n: number) => (typeof s === "string" ? s.trim().slice(0, n) : "");

export async function POST(req: Request) {
  if (!allow(req, "sponsor", 10, 600_000)) return tooMany();
  if (!razorpayKeys()) return fail("Payments aren’t set up yet.", 503);

  const b = await req.json().catch(() => null);
  const currency: unknown = b?.currency;
  if (!isCurrency(currency)) return fail("Choose a currency.", 400);
  const c = CURRENCIES[currency];
  const amount = Number(b.amount);
  if (!Number.isFinite(amount) || amount < c.min || amount > c.max)
    return fail(`Enter an amount from ${c.symbol}${c.min} to ${c.symbol}${c.max.toLocaleString("en-US")}.`, 400);

  try {
    // Razorpay counts in the smallest unit (paise, cents)
    const { keyId, order } = await createOrder(Math.round(amount * 100), currency, { purpose: "GetFoss sponsorship", name: clip(b.name, 60), message: clip(b.message, 200) });
    // Razorpay has no webhook for this step. Recorded after the reply, so a slow database can't hold up checkout.
    after(() => savePayment({ id: order.id, order: order.id, at: new Date().toISOString(), amount: order.amount, currency: order.currency, status: "initiated" }).catch(console.error));
    return NextResponse.json({ ok: true, keyId, orderId: order.id, amount: order.amount, currency: order.currency });
  } catch (e) {
    console.error(e);
    return fail("Couldn’t start the payment. Try again, or pick another currency.", 502);
  }
}
