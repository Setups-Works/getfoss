import { createHmac, timingSafeEqual } from "node:crypto";
import { savePayment, type PaymentStatus } from "@/lib/admin/payments";

export const dynamic = "force-dynamic";

const EVENTS: Record<string, PaymentStatus> = {
  "payment.authorized": "authorized",
  "payment.failed": "failed",
  "payment.captured": "captured",
  "order.paid": "captured",
  "refund.created": "refunded",
  "refund.processed": "refunded",
  "refund.failed": "captured",
  "payment.dispute.created": "disputed",
  "payment.dispute.under_review": "disputed",
  "payment.dispute.action_required": "disputed",
  "payment.dispute.won": "captured",
  "payment.dispute.closed": "captured",
  "payment.dispute.lost": "refunded",
};
/** These may move a payment back from "refunded" or "disputed". */
const SETTLES = ["refund.failed", "payment.dispute.won", "payment.dispute.closed", "payment.dispute.lost"];

/** Razorpay calls this for every event ticked on the webhook, whether the payment came from our form or the hosted button. */
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return new Response("Not configured", { status: 503 });
  const raw = await req.text();
  const want = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const got = Buffer.from(req.headers.get("x-razorpay-signature") ?? "");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return new Response("Bad signature", { status: 401 });

  let body;
  try { body = JSON.parse(raw); } catch { return new Response("Bad body", { status: 400 }); }
  const event = String(body?.event);
  const status = Object.hasOwn(EVENTS, event) ? EVENTS[event] : null;
  const p = body?.payload?.payment?.entity;
  if (status && p && typeof p.id === "string" && Number.isFinite(p.amount) && /^[A-Z]{3}$/.test(p.currency)) {
    // a lost dispute takes the money back without counting as a refund on the payment
    const back = event === "payment.dispute.lost" ? body.payload.dispute?.entity?.amount ?? p.amount : p.amount_refunded;
    // a failure here answers 500, and Razorpay sends the event again later
    await savePayment({
      id: p.id,
      at: new Date((p.created_at ?? Date.now() / 1000) * 1000).toISOString(),
      amount: p.amount,
      currency: p.currency,
      status,
      order: typeof p.order_id === "string" ? p.order_id : undefined,
      method: typeof p.method === "string" ? p.method.slice(0, 20) : undefined,
      reason: status === "failed" && typeof p.error_description === "string" ? p.error_description.slice(0, 200) : undefined,
      refunded: Number.isFinite(back) && back > 0 ? back : undefined,
    }, SETTLES.includes(event));
  }
  return new Response("ok");
}
