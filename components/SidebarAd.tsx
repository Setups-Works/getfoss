import { getSettings, VALID } from "@/lib/admin/settings";
import { AdUnit } from "./AdUnit";

/** Display ad at the bottom of the app page sidebar, kept well away from the download buttons. */
export async function SidebarAd() {
  const { adsense, adsenseSlot } = await getSettings();
  if (!VALID.adsense.test(adsense) || !VALID.adsenseSlot.test(adsenseSlot)) return null;
  return <div className="o5"><AdUnit client={adsense} slot={adsenseSlot} /></div>;
}
