"use client";
import Link from "@/components/Link";
import { useEffect, useState } from "react";
import { Icon } from "./Icon";
import { CURRENCIES, type Currency } from "@getfoss/shared/sponsor";

type Razorpay = new (options: Record<string, unknown>) => { open: () => void; on: (event: string, fn: (r: { error?: { description?: string } }) => void) => void };
declare global { interface Window { Razorpay?: Razorpay } }

/** Razorpay's script is loaded only when someone presses the pay button. */
const loadCheckout = () =>
  new Promise<Razorpay>((resolve, reject) => {
    if (window.Razorpay) return resolve(window.Razorpay);
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error("blocked")));
    s.onerror = () => { s.remove(); reject(new Error("blocked")); };
    document.head.appendChild(s);
  });

const post = (url: string, body: unknown) => fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then((r) => r.json());

export function SponsorForm({ country, ready, stripeReady }: { country: string; ready: boolean; stripeReady: boolean }) {
  const [currency, setCurrency] = useState<Currency>(country && country !== "IN" ? "USD" : "INR");
  const [amount, setAmount] = useState(String(CURRENCIES[currency].presets[1]));
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busyStripe, setBusyStripe] = useState(false);

  // Stripe sends people back here after paying or backing out of its page
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    if (q.has("thanks")) setDone("stripe");
    else if (q.has("canceled")) setError("The payment was canceled. You haven’t been charged.");
  }, []);

  const pick = (c: Currency) => { setCurrency(c); setAmount(String(CURRENCIES[c].presets[1])); setError(""); };

  // without a country header (local, some hosts), go by the browser's time zone
  useEffect(() => {
    if (country) return;
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz !== "Asia/Kolkata" && tz !== "Asia/Calcutta") pick("USD");
  }, [country]);

  const c = CURRENCIES[currency];

  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const [Checkout, order] = await Promise.all([loadCheckout(), post("/api/sponsor/order", { amount: Number(amount), currency, name, message })]);
      if (!order.ok) { setError(order.error); setBusy(false); return; }
      const rzp = new Checkout({
        key: order.keyId,
        order_id: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: "GetFoss",
        description: "Sponsorship",
        notes: { purpose: "GetFoss sponsorship" },
        prefill: { name },
        // the GetFoss logo and blue (colors.light.accent in the shared theme)
        image: `${location.origin}/logo.png`,
        theme: { color: "#0C85FF" },
        modal: { ondismiss: () => setBusy(false) },
        handler: async (res: Record<string, string>) => {
          const check = await post("/api/sponsor/verify", res).catch(() => null);
          setBusy(false);
          if (check?.ok) setDone(res.razorpay_payment_id);
          else setError(`We couldn’t confirm the payment. If you were charged, contact us with this id: ${res.razorpay_payment_id}`);
        },
      });
      rzp.on("payment.failed", (r) => setError(r.error?.description ?? "The payment failed."));
      rzp.open();
    } catch {
      setError("Couldn’t open the payment window. Check your connection or content blocker and try again.");
      setBusy(false);
    }
  };

  const payStripe = async () => {
    setBusyStripe(true);
    setError("");
    try {
      const r = await post("/api/sponsor/stripe", { amount: Number(amount), currency, name, message });
      if (!r.ok) { setError(r.error); setBusyStripe(false); return; }
      location.assign(r.url);
    } catch {
      setError("Couldn’t start the payment. Check your connection and try again.");
      setBusyStripe(false);
    }
  };

  if (done)
    return (
      <div className="card pad sponsor" role="status">
        <span className="sponsor-ic"><Icon n="heart" size={32} /></span>
        <h2>Thank you for sponsoring GetFoss!</h2>
        <p>{done === "stripe" ? "Your payment went through. A receipt is on its way from Stripe." : <>Your payment went through. Payment id: <code>{done}</code></>}</p>
      </div>
    );

  return (
    <form className="card pad sponsor" onSubmit={pay}>
      <div className="sponsor-row" role="group" aria-label="Currency">
        {(Object.keys(CURRENCIES) as Currency[]).map((k) => (
          <button key={k} type="button" className="sponsor-chip" aria-pressed={k === currency} title={CURRENCIES[k].label} onClick={() => pick(k)}>
            {CURRENCIES[k].symbol} {k}
          </button>
        ))}
      </div>
      <div className="sponsor-row" role="group" aria-label="Amount">
        {c.presets.map((v) => (
          <button key={v} type="button" className="sponsor-chip big" aria-pressed={amount === String(v)} onClick={() => setAmount(String(v))}>
            {c.symbol}{v.toLocaleString("en-US")}
          </button>
        ))}
      </div>
      <label>
        <span>Amount in {currency}</span>
        <input type="number" inputMode="decimal" min={c.min} max={c.max} step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
      </label>
      <label>
        <span>Name (optional)</span>
        <input maxLength={60} autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <label>
        <span>Message (optional)</span>
        <input maxLength={200} value={message} onChange={(e) => setMessage(e.target.value)} />
      </label>
      <button className="sponsor-pay" disabled={busy || busyStripe || !ready}>
        <Icon n="heart" size={20} />{busy ? "Opening…" : `Sponsor ${c.symbol}${amount || 0}`}
      </button>
      {stripeReady && (
        <button type="button" className="sponsor-pay stripe" data-sponsor="Stripe card" disabled={busy || busyStripe || !amount} onClick={payStripe}>
          <Icon n="heart" size={20} />{busyStripe ? "Opening…" : `Pay by card with Stripe ${c.symbol}${amount || 0}`}
        </button>
      )}
      {!ready && <p className="note-box">{stripeReady ? "UPI and net banking aren’t available yet. You can pay by card with Stripe." : "This option isn’t available yet. Please use the Razorpay button or Buy Me a Coffee."}</p>}
      {error && <p className="sponsor-err" role="alert">{error}</p>}
      <p className="sponsor-fine">Payments are handled securely by Razorpay or Stripe. GetFoss never sees your card, UPI or bank details. <Link href="/refund">Refund policy</Link></p>
    </form>
  );
}
