import { createHmac, timingSafeEqual } from "node:crypto";

/** Server only. The secret key (sk_live_… / sk_test_…) is from the Stripe dashboard, Developers, API keys. */
export const stripeKey = () => process.env.STRIPE_SECRET_KEY || null;

/** A hosted Stripe Checkout page for a one-time sponsorship. `amount` is in the smallest unit (cents, paise). */
export async function createCheckout(amount: number, currency: string, origin: string, meta: Record<string, string>) {
  const key = stripeKey();
  if (!key) throw new Error("Stripe is not configured");
  const form = new URLSearchParams({
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": currency.toLowerCase(),
    "line_items[0][price_data][unit_amount]": String(amount),
    "line_items[0][price_data][product_data][name]": "GetFoss sponsorship",
    success_url: `${origin}/sponsor?thanks=1`,
    cancel_url: `${origin}/sponsor?canceled=1`,
  });
  for (const [k, v] of Object.entries(meta)) if (v) form.set(`metadata[${k}]`, v);
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/x-www-form-urlencoded" },
    body: form,
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Stripe checkout failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as { id: string; url: string; amount_total: number; currency: string };
}

/** The `Stripe-Signature` header holds a timestamp and one or more HMAC-SHA256 signatures of "timestamp.body". */
export function validStripeSignature(raw: string, header: string, secret: string, now = Date.now()) {
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!/^\d+$/.test(t) || Math.abs(now / 1000 - Number(t)) > 300) return false;
  const want = Buffer.from(createHmac("sha256", secret).update(`${t}.${raw}`).digest("hex"));
  return parts.some(([k, v]) => {
    const got = Buffer.from(k === "v1" ? v ?? "" : "");
    return got.length === want.length && timingSafeEqual(got, want);
  });
}
