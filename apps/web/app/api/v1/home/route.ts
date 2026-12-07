import { NextResponse } from "next/server";
import type { HomeResponse } from "@getfoss/shared/api";
import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogFeatured, catalogPlatform, catalogSponsored } from "@/lib/catalog";
import { summary } from "@/lib/mobileApi";
import { PLATFORM_ORDER } from "@/lib/platforms";
import { allow, tooMany } from "@/lib/ratelimit";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!allow(req, "v1-home", 60)) return tooMany();
  await ensureRuntime();
  const body: HomeResponse = {
    sponsored: catalogSponsored(4).map((a) => summary(a)),
    picks: catalogFeatured(8).map((a) => summary(a)),
    platforms: PLATFORM_ORDER.map((id) => ({ id, apps: catalogPlatform(id, 8).map((a) => summary(a, id)) })),
  };
  return NextResponse.json(body);
}
