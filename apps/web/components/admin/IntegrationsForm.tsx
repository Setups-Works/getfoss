"use client";
import { useActionState } from "react";
import { saveIntegrations } from "@/app/(admin)/admin/actions";
import type { Settings } from "@/lib/admin/settings";

function Field({ id, label, hint, value, placeholder }: { id: string; label: string; hint: string; value: string; placeholder: string }) {
  return (
    <div className="adm-field">
      <label htmlFor={id}>{label}</label>
      <input id={id} name={id} defaultValue={value} placeholder={placeholder} autoComplete="off" spellCheck={false} />
      <small>{hint}</small>
    </div>
  );
}

export function IntegrationsForm({ s }: { s: Settings }) {
  const [state, action, pending] = useActionState(saveIntegrations, undefined);
  return (
    <form action={action} className="adm-form">
      <label className="adm-check"><input type="checkbox" name="track" defaultChecked={s.track} /> Built-in analytics (page views, referrers, UTM, outbound clicks — no cookies)</label>
      <Field id="ga4" label="Google Analytics 4 measurement id" value={s.ga4} placeholder="G-XXXXXXXXXX" hint="Analytics → Admin → Data streams → Web → Measurement ID." />
      <Field id="clarity" label="Microsoft Clarity project id" value={s.clarity} placeholder="abc123xyz9" hint="Clarity → Settings → Overview → Project ID (heatmaps and session recordings)." />
      <Field id="adsense" label="Google AdSense publisher id" value={s.adsense} placeholder="ca-pub-1234567890123456" hint="AdSense → Account → Account information. Used for ads.txt, the ad script and the ads section of the privacy page. Left blank, GetFoss’s own id is used." />
      <Field id="adsenseSlot" label="AdSense sidebar ad unit id" value={s.adsenseSlot} placeholder="1234567890" hint="AdSense → Ads → By ad unit → Display ad → the data-ad-slot number. Shown under “Similar” on app pages." />
      <Field id="googleVerify" label="Google Search Console verification" value={s.googleVerify} placeholder="paste the meta tag or just its content value" hint="Search Console → Add property → URL prefix → HTML tag." />
      <Field id="bingVerify" label="Bing Webmaster verification" value={s.bingVerify} placeholder="32-character code" hint="Bing Webmaster Tools → Add site → HTML meta tag (msvalidate.01)." />
      {state?.error && <p className="check-msg bad" role="alert">{state.error}</p>}
      {state?.ok && <p className="check-msg ok" role="status">{state.ok}</p>}
      <button type="submit" className="btn-dl" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
    </form>
  );
}
