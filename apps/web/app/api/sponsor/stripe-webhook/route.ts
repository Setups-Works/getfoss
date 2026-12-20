import { savePayment, type Payment, type PaymentStatus } from "@/lib/admin/payments";
import { validStripeSignature } from "@/lib/stripe";

export const dynamic = "force-dynamic";

/** These may move a payment back from "refunded" or "disputed". */
const SETTLES = ["charge.dispute.closed"];

type Obj = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" ? v : undefined);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** One Payment from a Checkout Session (`order` is its id, `id` the payment once there is one). */
function fromSession(s: Obj, status: PaymentStatus, reason?: string): Payment | null {
  const amount = num(s.amount_total), currency = str(s.currency)?.toUpperCase();
  if (!str(s.id) || amount === undefined || !currency) return null;
  return { id: str(s.payment_intent) ?? s.id as string, order: s.id as string, at: new Date((num(s.created) ?? Date.now() / 1000) * 1000).toISOString(), amount, currency, status, reason };
}

/** One Payment from a charge, which knows its payment intent but not the checkout session. */
function fromCharge(c: Obj, status: PaymentStatus, refunded?: number): Payment | null {
  const amount = num(c.amount), currency = str(c.currency)?.toUpperCase();
  const id = str(c.payment_intent);
  if (!id || amount === undefined || !currency) return null;
  const type = str((c.payment_method_details as Obj | undefined)?.type);
  return { id, at: new Date((num(c.created) ?? Date.now() / 1000) * 1000).toISOString(), amount, currency, status, method: type?.slice(0, 20), refunded: refunded || undefined };
}

/** Stripe calls this for each event ticked on the webhook endpoint. Our form is the only thing that makes Checkouts, so all of them are sponsorships. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return new Response("Not configured", { status: 503 });
  const raw = await req.text();
  if (!validStripeSignature(raw, req.headers.get("stripe-signature") ?? "", secret)) return new Response("Bad signature", { status: 401 });

  let event: Obj;
  try { event = JSON.parse(raw); } catch { return new Response("Bad body", { status: 400 }); }
  const o = ((event.data as Obj | undefined)?.object ?? {}) as Obj;

  let p: Payment | null = null;
  let settle = false;
  switch (event.type) {
    case "checkout.session.completed":
      // a delayed method (bank debit) completes unpaid and reports later with async_payment_*
      p = fromSession(o, o.payment_status === "paid" ? "captured" : "authorized");
      break;
    case "checkout.session.async_payment_succeeded": p = fromSession(o, "captured"); break;
    case "checkout.session.async_payment_failed": p = fromSession(o, "failed", "The payment didn’t go through"); break;
    case "charge.refunded": p = fromCharge(o, "refunded", num(o.amount_refunded)); break;
    case "charge.dispute.created": {
      const id = str(o.payment_intent), amount = num(o.amount), currency = str(o.currency)?.toUpperCase();
      if (id && amount !== undefined && currency) p = { id, at: new Date((num(o.created) ?? Date.now() / 1000) * 1000).toISOString(), amount, currency, status: "disputed" };
      break;
    }
    case "charge.dispute.closed": {
      const id = str(o.payment_intent), amount = num(o.amount), currency = str(o.currency)?.toUpperCase();
      if (id && amount !== undefined && currency) {
        const won = o.status === "won";
        p = { id, at: new Date((num(o.created) ?? Date.now() / 1000) * 1000).toISOString(), amount, currency, status: won ? "captured" : "refunded", refunded: won ? undefined : amount };
        settle = true;
      }
      break;
    }
    case "payment_intent.payment_failed": {
      const err = o.last_payment_error as Obj | undefined;
      const amount = num(o.amount), currency = str(o.currency)?.toUpperCase();
      if (str(o.id) && amount !== undefined && currency)
        p = { id: o.id as string, at: new Date((num(o.created) ?? Date.now() / 1000) * 1000).toISOString(), amount, currency, status: "failed", reason: str(err?.message)?.slice(0, 200) };
      break;
    }
  }
  // a failure here answers 500, and Stripe sends the event again
  if (p) await savePayment(p, settle || SETTLES.includes(String(event.type)));
  return new Response("ok");
}
