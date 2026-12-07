import Script from "next/script";
import { Suspense } from "react";
import { getSettings } from "@/lib/admin/settings";
import { Tracker } from "./Tracker";

/** Third-party tags are only added when the admin has set their ids (Admin → Integrations), and never for Do-Not-Track visitors. */
export async function Analytics() {
  const s = await getSettings();
  return (
    <>
      {s.track && <Suspense fallback={null}><Tracker /></Suspense>}
      {s.ga4 && (
        <>
          <Script id="ga4-src" src={`https://www.googletagmanager.com/gtag/js?id=${s.ga4}`} strategy="afterInteractive" />
          <Script id="ga4" strategy="afterInteractive">{`if(navigator.doNotTrack!=='1'){window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${s.ga4}',{anonymize_ip:true});}`}</Script>
        </>
      )}
      {s.clarity && (
        <Script id="clarity" strategy="afterInteractive">{`if(navigator.doNotTrack!=='1'){(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","${s.clarity}");}`}</Script>
      )}
    </>
  );
}
