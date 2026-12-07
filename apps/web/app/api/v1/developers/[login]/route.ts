import { NextResponse } from "next/server";
import type { DeveloperResponse } from "@getfoss/shared/api";
import { ensureRuntime } from "@/lib/admin/runtime";
import { catalogByOwner, isBlocked } from "@/lib/catalog";
import { GhError, getIcon, pmap } from "@/lib/github";
import { summary } from "@/lib/mobileApi";
import { allow, tooMany } from "@/lib/ratelimit";
import { loadDeveloper, loadDeveloperRepos } from "@/lib/repo";

export const dynamic = "force-dynamic";

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function GET(req: Request, { params }: { params: Promise<{ login: string }> }) {
  if (!allow(req, "v1-developer", 30)) return tooMany();
  const { login } = await params;
  await ensureRuntime();
  if (!/^[\w.-]+$/.test(login) || isBlocked(`${login}/x`)) return fail("Developer not found", 404);
  let dev;
  try {
    dev = await loadDeveloper(login);
  } catch (e) {
    return e instanceof GhError && !e.missing ? fail("GitHub is busy. Try again shortly.", 503) : fail("Developer not found", 404);
  }
  const apps = catalogByOwner(dev.login);
  const have = new Set(apps.map((a) => a.fullName));
  const found = (await loadDeveloperRepos(dev.login)).filter((r) => !have.has(r.fullName) && !isBlocked(r.fullName)).slice(0, 30);
  const repos = await pmap(found, 8, async (r, i) => ({ ...r, icon: await getIcon(r.owner, r.name, i < 12).catch(() => undefined) }));
  const body: DeveloperResponse = {
    developer: {
      login: dev.login, name: dev.name, avatar: dev.avatar, type: dev.type, bio: dev.bio, url: dev.url,
      followers: dev.followers, publicRepos: dev.publicRepos, blog: dev.blog,
    },
    apps: apps.map((a) => summary(a)),
    repos: repos.map((a) => summary(a)),
  };
  return NextResponse.json(body);
}
