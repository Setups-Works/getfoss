"use client";
import { useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import { useBarePath } from "@/lib/useLocale";
import { isDownloadLink } from "@/lib/downloads";

const dnt = () => typeof navigator !== "undefined" && (navigator.doNotTrack === "1" || (window as unknown as { doNotTrack?: string }).doNotTrack === "1");
const send = (body: object) => {
  try { navigator.sendBeacon("/api/track", JSON.stringify(body)); } catch { /* ignore */ }
};

/** For a download the page starts by itself, which no click listener sees. */
export const trackDownload = (url: string) => {
  if (!dnt()) send({ t: "dl", p: stripLocale(location.pathname), to: url });
};

/** Page views, app downloads + outbound-link clicks for the admin Analytics page. No cookies, honours Do Not Track. */
export function Tracker() {
  const path = useBarePath();
  const sp = useSearchParams();
  const first = useRef(true);
  const q = sp.get("q") ?? "";

  useEffect(() => {
    if (dnt()) return;
    const p = new URLSearchParams(location.search);
    const utm = first.current ? { s: p.get("utm_source") ?? "", m: p.get("utm_medium") ?? "", c: p.get("utm_campaign") ?? "" } : undefined;
    send({ t: "pv", p: path, r: first.current ? document.referrer : "", u: utm, q });
    first.current = false;
  }, [path, q]);

  useEffect(() => {
    if (dnt()) return;
    const onClick = (e: MouseEvent) => {
      // sponsor options say which one they are with data-sponsor
      const option = (e.target as Element | null)?.closest?.("a[href],button")?.closest("[data-sponsor]");
      if (option) return send({ t: "sp", p: stripLocale(location.pathname), to: option.getAttribute("data-sponsor") });
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || !/^https?:$/.test(a.protocol)) return;
      if (isDownloadLink(a)) return send({ t: "dl", p: stripLocale(location.pathname), to: a.href });
      if (a.host === location.host) return;
      send({ t: "out", p: stripLocale(location.pathname), to: a.href });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
