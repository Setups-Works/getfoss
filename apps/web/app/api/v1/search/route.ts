import { NextResponse } from "next/server";
import type { SearchResponse } from "@getfoss/shared/api";
import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogSearch } from "@/lib/catalog";
import { liveDevs, liveRepos } from "@/lib/liveSearch";
import { summary } from "@/lib/mobileApi";
import { allow, tooMany } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

/** Repositories and developers from GitHub. Low limit: every call spends GitHub allowance. */
export async function GET(req: Request) {
  if (!allow(req, "v1-search", 20)) return tooMany();
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) return NextResponse.json({ repos: [], developers: [] } satisfies SearchResponse);
  await ensureRuntime();
  const listed = new Set(catalogSearch(q, 12).map((a) => a.fullName));
  const [repos, developers] = await Promise.all([liveRepos(q, 12, listed), liveDevs(q, 8)]);
  const body: SearchResponse = { repos: repos.map((a) => summary(a)), developers };
  return NextResponse.json(body);
}
