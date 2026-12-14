import { NextResponse } from "next/server";
import { allow, tooMany } from "@/lib/ratelimit";
import { validSignature } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!allow(req, "sponsor-verify", 20, 600_000)) return tooMany();
  const b = await req.json().catch(() => null);
  const ok = !!b && validSignature(String(b.razorpay_order_id), String(b.razorpay_payment_id), String(b.razorpay_signature));
  return NextResponse.json({ ok }, { status: ok ? 200 : 400 });
}
