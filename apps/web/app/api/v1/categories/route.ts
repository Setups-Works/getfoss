import { NextResponse } from "next/server";
import type { CategoriesResponse } from "@getfoss/shared/api";
import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogCategoryCounts } from "@/lib/catalog";
import { CATEGORY_ORDER } from "@/lib/categories";
import { allow, tooMany } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!allow(req, "v1-categories", 60)) return tooMany();
  await ensureRuntime();
  const counts = catalogCategoryCounts();
  const body: CategoriesResponse = { categories: CATEGORY_ORDER.map((id) => ({ id, count: counts[id] ?? 0 })) };
  return NextResponse.json(body);
}
