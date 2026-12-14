import { createHmac, timingSafeEqual } from "node:crypto";

/** Server only. Both keys come from the Razorpay dashboard (Settings, API keys). */
export function razorpayKeys() {
  const id = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  return id && secret ? { id, secret } : null;
}

export async function createOrder(amount: number, currency: string, notes: Record<string, string>) {
  const keys = razorpayKeys();
  if (!keys) throw new Error("Razorpay is not configured");
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: { authorization: `Basic ${btoa(`${keys.id}:${keys.secret}`)}`, "content-type": "application/json" },
    body: JSON.stringify({ amount, currency, notes }),
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Razorpay order failed: ${res.status} ${await res.text()}`);
  return { keyId: keys.id, order: (await res.json()) as { id: string; amount: number; currency: string } };
}

/** Checkout signs "order_id|payment_id" with the key secret. */
export function validSignature(orderId: string, paymentId: string, signature: string) {
  const keys = razorpayKeys();
  if (!keys) return false;
  const want = Buffer.from(createHmac("sha256", keys.secret).update(`${orderId}|${paymentId}`).digest("hex"));
  const got = Buffer.from(signature);
  return got.length === want.length && timingSafeEqual(got, want);
}
