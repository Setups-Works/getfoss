"use client";
import { useEffect, useRef } from "react";

/**
 * Razorpay's hosted Payment Button, used while there are no API keys. Its script draws the button inside the
 * form that holds it; React doesn't run <script> tags written in JSX, so it is added after mounting.
 */
export function RazorpayButton({ id }: { id: string }) {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (!form.current || form.current.childElementCount) return; // effects run twice in development
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/payment-button.js";
    s.dataset.payment_button_id = id;
    s.async = true;
    form.current.appendChild(s);
  }, [id]);
  return <form ref={form} className="sponsor-hosted" />;
}
