import { githubToken } from "../auth";
import { getIcon, getInstallCommands, getScreenshots, type App } from "../github";
import { reposBatch } from "../graphql";
import { loadRepo } from "../repo";
import { SITE } from "../site";
import { audit, getExtras, saveExtras } from "./data";

export const REPO_RE = /^[\w.-]+\/[\w.-]+$/;

/** A full catalog-style entry (downloads, icon, install commands, screenshots) for any public repo. Throws if it doesn't exist. */
export async function buildApp(fullName: string): Promise<App> {
  const [owner, name] = fullName.split("/");
  const hit = (await reposBatch([fullName])).get(fullName.toLowerCase());
  const base = hit ? hit.app : (await loadRepo(owner, name)).app;
  const icon = await getIcon(owner, name, true).catch(() => undefined);
  const [installs, screenshots] = await Promise.all([getInstallCommands(owner, name), getScreenshots(owner, name, icon)]);
  return { ...base, icon, ...(installs.length ? { installs } : {}), ...(screenshots.length ? { screenshots } : {}) };
}

export async function addExtra(fullName: string): Promise<App> {
  const app = await buildApp(fullName);
  const list = (await getExtras()).filter((a) => a.fullName.toLowerCase() !== app.fullName.toLowerCase());
  await saveExtras([app, ...list]);
  await audit("add-app", app.fullName);
  return app;
}

export interface Limit { name: string; remaining: number; limit: number; reset: string }

/** GitHub rate-limit status (this endpoint is free: it does not use up any allowance). */
export async function githubLimits(): Promise<Limit[] | null> {
  try {
    const token = await githubToken();
    const res = await fetch("https://api.github.com/rate_limit", {
      headers: { Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const r = (await res.json()).resources as Record<string, { limit: number; remaining: number; reset: number }>;
    return (["core", "graphql", "search"] as const).map((k) => ({
      name: k === "core" ? "REST API" : k === "graphql" ? "GraphQL" : "Search",
      remaining: r[k].remaining,
      limit: r[k].limit,
      reset: new Date(r[k].reset * 1000).toISOString(),
    }));
  } catch {
    return null;
  }
}

/** Starts the daily-ingest GitHub Action on demand (serverless hosts can't run it themselves). */
export async function dispatchIngest(): Promise<{ ok: boolean; message: string }> {
  const repo = process.env.ADMIN_GH_REPO || SITE.repo.replace(/^https?:\/\/github\.com\//, "");
  const token = process.env.ADMIN_GH_TOKEN;
  if (!repo || !token) return { ok: false, message: "Set ADMIN_GH_REPO (owner/name) and ADMIN_GH_TOKEN (fine-grained token with Actions: read & write) to enable this button." };
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/ingest.yml/dispatches`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      body: JSON.stringify({ ref: process.env.ADMIN_GH_BRANCH || "main" }),
      cache: "no-store",
    });
    return res.status === 204 ? { ok: true, message: "Ingest started. It takes about two minutes; the catalog updates when the workflow commits." } : { ok: false, message: `GitHub answered ${res.status}. Check the token and repo name.` };
  } catch {
    return { ok: false, message: "Couldn't reach GitHub." };
  }
}
