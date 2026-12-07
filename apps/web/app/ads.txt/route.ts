import { getSettings, VALID } from "@/lib/admin/settings";

export const dynamic = "force-dynamic";

/** Authorised Digital Sellers file, built from the publisher id saved in Admin → Integrations. */
export async function GET() {
  const { adsense } = await getSettings();
  if (!VALID.adsense.test(adsense)) return new Response("Not found", { status: 404 });
  return new Response(`google.com, ${adsense.replace(/^ca-/, "")}, DIRECT, f08c47fec0942fa0\n`, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}
