import { getSettings, VALID } from "@/lib/admin/settings";

export const dynamic = "force-dynamic";

/** GetFoss's own AdSense account (public by design). Used until an id is saved, so AdSense can verify the site before ads are on. */
const DEFAULT_PUBLISHER = "pub-6621171335214437";

/** Authorised Digital Sellers file. A publisher id saved in Admin → Integrations takes precedence. */
export async function GET() {
  const { adsense } = await getSettings();
  const publisher = VALID.adsense.test(adsense) ? adsense.replace(/^ca-/, "") : DEFAULT_PUBLISHER;
  return new Response(`google.com, ${publisher}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
