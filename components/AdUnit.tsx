"use client";
import { useEffect, useRef } from "react";

/** One responsive AdSense display unit. The loader script comes from <AdSense />. */
export function AdUnit({ client, slot }: { client: string; slot: string }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    const w = window as unknown as { adsbygoogle?: object[] };
    (w.adsbygoogle ??= []).push({});
  }, []);
  return <ins className="adsbygoogle" style={{ display: "block" }} data-ad-client={client} data-ad-slot={slot} data-ad-format="auto" data-full-width-responsive="true" />;
}
