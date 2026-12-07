"use client";
import { Suspense, useEffect } from "react";
import { Tracker } from "./Tracker";

const add = (id: string, src?: string, code?: string) => {
  if (document.getElementById(id)) return;
  const s = document.createElement("script");
  s.id = id;
  if (src) { s.src = src; s.async = true; }
  if (code) s.text = code;
  document.head.appendChild(s);
};

/**
 * Loads Google Analytics / Microsoft Clarity from the ids saved in Admin → Integrations. Read at runtime
 * (not baked into the cached pages), so changes apply within a minute. Skipped for Do-Not-Track visitors.
 */
export function Analytics() {
  useEffect(() => {
    if (navigator.doNotTrack === "1") return;
    fetch("/api/config")
      .then((r) => r.json())
      .then(({ ga4, clarity }: { ga4?: string; clarity?: string }) => {
        if (ga4 && /^G-[A-Z0-9]{4,14}$/.test(ga4)) {
          add("ga4-src", `https://www.googletagmanager.com/gtag/js?id=${ga4}`);
          add("ga4", undefined, `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${ga4}',{anonymize_ip:true});`);
        }
        if (clarity && /^[a-z0-9]{6,16}$/.test(clarity)) {
          add("clarity", undefined, `(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${clarity}");`);
        }
      })
      .catch(() => {});
  }, []);
  return <Suspense fallback={null}><Tracker /></Suspense>;
}
