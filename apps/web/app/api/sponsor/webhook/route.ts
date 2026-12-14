import { createHmac, timingSafeEqual } from "node:crypto";
import { addPayment } from "@/lib/admin/payments";

export const dynamic = "force-dynamic";

/** Razorpay calls this for every captured payment, whether it came from our form or the hosted button. */
export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return new Response("Not configured", { status: 503 });
  const raw = await req.text();
  const want = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const got = Buffer.from(req.headers.get("x-razorpay-signature") ?? "");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return new Response("Bad signature", { status: 401 });

  let body;
  try { body = JSON.parse(raw); } catch { return new Response("Bad body", { status: 400 }); }
  const p = body?.event === "payment.captured" ? body.payload?.payment?.entity : null;
  if (p && typeof p.id === "string" && Number.isFinite(p.amount) && /^[A-Z]{3}$/.test(p.currency)) {
    // a failure here answers 500, and Razorpay sends the event again later
    await addPayment({ id: p.id, at: new Date((p.created_at ?? Date.now() / 1000) * 1000).toISOString(), amount: p.amount, currency: p.currency });
  }
  return new Response("ok");
}
