import { NextResponse } from "next/server";
import type { ListResponse } from "@getfoss/shared/api";
import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogCategory, catalogPlatform, catalogSearch } from "@/lib/catalog";
import { isCategory } from "@/lib/categories";
import { summary } from "@/lib/mobileApi";
import { isPlatform } from "@/lib/platforms";
import { allow, tooMany } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

const PAGE = 30;

/** Catalog listing: ?q=, ?category= or ?platform= (platform also narrows the first two), plus ?page=. */
export async function GET(req: Request) {
  if (!allow(req, "v1-apps", 120)) return tooMany();
  const sp = new URL(req.url).searchParams;
  const q = sp.get("q")?.trim().slice(0, 80) ?? "";
  const category = sp.get("category") ?? "";
  const p = sp.get("platform") ?? "";
  const platform = isPlatform(p) ? p : undefined;
  const page = Math.max(1, Math.floor(Number(sp.get("page")) || 1));
  await ensureRuntime();
  const all = q
    ? catalogSearch(q, 120, platform)
    : isCategory(category)
      ? catalogCategory(category, 2000, platform)
      : platform ? catalogPlatform(platform, 2000) : [];
  const body: ListResponse = {
    apps: all.slice((page - 1) * PAGE, page * PAGE).map((a) => summary(a, platform)),
    total: all.length,
    page,
    end: page * PAGE >= all.length,
  };
  return NextResponse.json(body);
}
