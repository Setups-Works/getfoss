import { NextResponse } from "next/server";
import { SITE } from "@/lib/site";
import { loadRepo } from "@/lib/repo";

export const revalidate = 3600;

/** This project's own GitHub star count for the header button (kept out of the layout so pages can be cached). */
export async function GET() {
  const [owner, name] = SITE.repo.replace(/^https?:\/\/github\.com\//, "").split("/");
  const stars = owner && name ? await loadRepo(owner, name).then((r) => r.app.stars).catch(() => null) : null;
  return NextResponse.json({ stars }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
