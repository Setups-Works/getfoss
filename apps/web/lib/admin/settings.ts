import { store } from "./store";

/** Site-wide integrations the admin can switch on without a redeploy. */
export interface Settings {
  ga4: string;          // Google Analytics 4 measurement id, e.g. G-ABC123XYZ
  clarity: string;      // Microsoft Clarity project id
  googleVerify: string; // Search Console HTML-tag verification token
  bingVerify: string;   // Bing Webmaster verification token
  adsense: string;      // Google AdSense publisher id, e.g. ca-pub-1234567890123456
  adsenseSlot: string;  // ad unit id for the app page sidebar
  track: boolean;       // built-in privacy-friendly analytics (the Analytics page)
}

/** GetFoss's own AdSense account (public by design). Used when neither the admin panel nor the environment sets one. */
const ADSENSE_DEFAULT = "ca-pub-6621171335214437";

const DEFAULTS = (): Settings => ({
  ga4: process.env.NEXT_PUBLIC_GA_ID ?? "",
  clarity: process.env.NEXT_PUBLIC_CLARITY_ID ?? "",
  googleVerify: process.env.GOOGLE_SITE_VERIFICATION ?? "",
  bingVerify: process.env.BING_SITE_VERIFICATION ?? "",
  adsense: process.env.ADSENSE_PUBLISHER_ID ?? "",
  adsenseSlot: process.env.ADSENSE_SIDEBAR_SLOT ?? "",
  track: true,
});

export const VALID = {
  adsenseSlot: /^\d{6,20}$/,
  adsense: /^ca-pub-\d{16}$/,
  ga4: /^G-[A-Z0-9]{4,14}$/,
  clarity: /^[a-z0-9]{6,16}$/,
  googleVerify: /^[\w-]{10,100}$/,
  bingVerify: /^[A-Fa-f0-9]{32}$/,
};

let cache: { at: number; v: Settings } | null = null;

/** Never throws: if storage is down the site keeps rendering with the defaults. */
export async function getSettings(): Promise<Settings> {
  if (cache && Date.now() - cache.at < 60_000) return cache.v;
  let v = DEFAULTS();
  try {
    const saved = await store.get<Partial<Settings>>("settings");
    if (saved) v = { ...v, ...saved };
  } catch { /* keep defaults */ }
  // Saving any integration stores a blank AdSense id too, so fall back after merging.
  if (!v.adsense) v.adsense = ADSENSE_DEFAULT;
  cache = { at: Date.now(), v };
  return v;
}

export async function saveSettings(s: Settings) {
  await store.set("settings", s);
  cache = null;
}
