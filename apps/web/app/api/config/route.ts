import { NextResponse } from "next/server";
import { getSettings } from "@/lib/admin/settings";

export const dynamic = "force-dynamic";

/** Public integration ids (not secrets) so the cached pages can load GA / Clarity without a rebuild. */
export async function GET() {
  const s = await getSettings();
  return NextResponse.json(
    { ga4: s.ga4, clarity: s.clarity },
    { headers: { "Cache-Control": "public, max-age=60, s-maxage=60" } },
  );
}
