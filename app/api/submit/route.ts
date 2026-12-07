import { allow, tooMany } from "@/lib/ratelimit";
import { NextResponse } from "next/server";
import { getSubmissions, saveSubmissions } from "@/lib/admin/data";
import { REPO_RE } from "@/lib/admin/ops";
import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogHas, isBlocked } from "@/lib/catalog";
import { loadRepo } from "@/lib/repo";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!allow(req, "submit", 5, 3_600_000)) return tooMany(); // 5 per IP per hour: keeps scripts out of the admin queue

  let repo = "";
  try {
    repo = String((await req.json()).repo ?? "").trim().replace(/^https?:\/\/github\.com\//, "").replace(/\.git$/, "").replace(/\/$/, "");
  } catch { /* bad body */ }
  if (!REPO_RE.test(repo)) return NextResponse.json({ ok: false, error: "Enter a repository as owner/name." }, { status: 400 });

  await ensureRuntime();
  if (isBlocked(repo)) return NextResponse.json({ ok: false, error: "This repository can't be listed." }, { status: 403 });
  if (catalogHas(repo)) return NextResponse.json({ ok: true, message: "Already listed on GetFoss." });

  let view;
  try {
    view = await loadRepo(...(repo.split("/") as [string, string]));
  } catch {
    return NextResponse.json({ ok: false, error: "Repository not found (or private)." }, { status: 404 });
  }
  const list = await getSubmissions();
  if (list.some((s) => s.fullName.toLowerCase() === view.app.fullName.toLowerCase() && s.status === "pending"))
    return NextResponse.json({ ok: true, message: "Already in the review queue." });
  list.push({ id: crypto.randomUUID(), fullName: view.app.fullName, at: new Date().toISOString(), stars: view.app.stars, license: view.app.license, status: "pending" });
  await saveSubmissions(list);
  return NextResponse.json({ ok: true, message: "Thanks! It’s in the review queue." });
}
