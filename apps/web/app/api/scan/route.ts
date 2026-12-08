import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { ensureRuntime, invalidateRuntime, runtime } from "@/lib/admin/runtime";
import { REPO_RE } from "@/lib/admin/ops";
import { allow, tooMany } from "@/lib/ratelimit";
import { getDone, getQueue, saveScan, scannerConfigured, type ScannedFile } from "@/lib/scans";

/** Used only by the scan workflow, which proves itself with ADMIN_SCAN_SECRET. */
export const dynamic = "force-dynamic";

function refused(req: Request): Response | null {
  if (!allow(req, "scan", 1000)) return tooMany();
  const want = Buffer.from(`Bearer ${process.env.ADMIN_SCAN_SECRET}`);
  const got = Buffer.from(req.headers.get("authorization") ?? "");
  return scannerConfigured() && got.length === want.length && timingSafeEqual(got, want) ? null : NextResponse.json({ error: "Not allowed" }, { status: 401 });
}

/** What to scan: apps visitors asked for, apps added by hand, and what is already done. */
export async function GET(req: Request) {
  const no = refused(req);
  if (no) return no;
  await ensureRuntime();
  const [queue, done] = await Promise.all([getQueue(), getDone()]);
  return NextResponse.json({ queue, done, extra: runtime().extras.map((a) => a.fullName) });
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : "");

function file(raw: unknown, repo: string): ScannedFile | null {
  const f = (raw ?? {}) as Record<string, unknown>;
  const url = text(f.url, 600);
  const sha256 = text(f.sha256, 64).toLowerCase();
  const result = f.result;
  if (result !== "clean" && result !== "flagged" && result !== "skipped") return null;
  if (!url.toLowerCase().startsWith(`https://github.com/${repo.toLowerCase()}/releases/download/`)) return null;
  if (sha256 ? !/^[0-9a-f]{64}$/.test(sha256) : result !== "skipped") return null;
  return {
    name: text(f.name, 200), url, sha256, tag: text(f.tag, 100), result, at: new Date().toISOString(),
    ...(f.threat ? { threat: text(f.threat, 200) } : {}),
    ...(f.note ? { note: text(f.note, 200) } : {}),
    ...(f.attested === true ? { attested: true } : {}),
  };
}

export async function POST(req: Request) {
  const no = refused(req);
  if (no) return no;
  const body = (await req.json().catch(() => null)) as { repo?: unknown; key?: unknown; files?: unknown } | null;
  const repo = text(body?.repo, 200);
  if (!REPO_RE.test(repo) || !Array.isArray(body?.files)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const files = body.files.slice(0, 20).map((f) => file(f, repo));
  if (files.some((f) => !f)) return NextResponse.json({ error: "Bad file entry" }, { status: 400 });
  await saveScan(repo, text(body.key, 200), files as ScannedFile[]);
  if (files.some((f) => f!.result === "flagged")) invalidateRuntime();
  return NextResponse.json({ ok: true });
}
