import { githubToken } from "../auth";
import { downloadsOf, getIcon, getInstallCommands, getScreenshots, type App } from "../github";
import { reposBatch } from "../graphql";
import { loadRepo } from "../repo";
import { audit, getExtras, saveExtras } from "./data";
import { dispatchWorkflow, workflowToken } from "./dispatch";

export const REPO_RE = /^[\w.-]+\/[\w.-]+$/;

/** A full catalog-style entry (downloads, icon, install commands, screenshots) for any public repo. Throws if it doesn't exist. */
export async function buildApp(fullName: string): Promise<App> {
  const [owner, name] = fullName.split("/");
  const hit = (await reposBatch([fullName])).get(fullName.toLowerCase());
  const base = hit ? hit.app : await loadRepo(owner, name).then(({ app, release }) => {
    const downloads = downloadsOf(release);
    return { ...app, version: release?.tag, downloads: Object.keys(downloads).length ? downloads : undefined };
  });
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

/** Starts the daily-ingest GitHub Action on demand. */
export async function dispatchIngest(): Promise<{ ok: boolean; message: string }> {
  if (!workflowToken()) return { ok: false, message: "Set ADMIN_GH_REPO (owner/name) and ADMIN_GH_TOKEN (fine-grained token with Actions: read & write) to enable this button." };
  const status = await dispatchWorkflow("ingest.yml");
  if (status === 204) return { ok: true, message: "Ingest started. It takes about two minutes; the catalog updates when the workflow commits." };
  return { ok: false, message: status ? `GitHub answered ${status}. Check the token and repo name.` : "Couldn't reach GitHub." };
}
