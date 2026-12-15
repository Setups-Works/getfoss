import { NextResponse } from "next/server";
import { SITE } from "@/lib/site";
import { getStarCount } from "@/lib/github";
import { loadRepo } from "@/lib/repo";

export const revalidate = 3600;

/** This project's own GitHub star count for the header button (kept out of the layout so pages can be cached). */
export async function GET() {
  const [owner, name] = SITE.repo.replace(/^https?:\/\/github\.com\//, "").split("/");
  // GitHub first: the catalog and ecosyste.ms lag behind, which showed 55 for a repo with 400+
  const stars = owner && name
    ? await getStarCount(owner, name).catch(() => loadRepo(owner, name).then((r) => r.app.stars).catch(() => null))
    : null;
  return NextResponse.json({ stars }, { headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400" } });
}
