import { getSettings, VALID } from "@/lib/admin/settings";

/**
 * The AdSense (Auto ads) script. Rendered only by pages with real content, never on search,
 * forms, legal, error or admin pages. React hoists it into <head> and de-duplicates it.
 */
export async function AdSense() {
  const { adsense } = await getSettings();
  if (!VALID.adsense.test(adsense)) return null;
  return <script async src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${adsense}`} crossOrigin="anonymous" />;
}
