import { allow, tooMany } from "@/lib/ratelimit";
import { ensureRuntime } from "@/lib/admin/runtime";
import { NextResponse } from "next/server";
import { catalogSearch } from "@/lib/catalog";
import { appPlatform } from "@/lib/icon";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!allow(req, "suggest", 120)) return tooMany();
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 2) return NextResponse.json([]);
  await ensureRuntime();
  return NextResponse.json(
    catalogSearch(q, 6).map((a) => ({
      owner: a.owner, name: a.name, icon: a.icon ?? null, platform: appPlatform(a) ?? null, stars: a.stars,
      desc: a.description.slice(0, 80), version: a.version ?? null,
    })),
  );
}
