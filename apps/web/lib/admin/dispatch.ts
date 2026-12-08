import { SITE } from "../site";

const last = new Map<string, number>();

export const workflowToken = () => process.env.ADMIN_GH_TOKEN;

/** Starts a GitHub Action on demand (serverless hosts can't run it themselves). Returns GitHub's status, or 0. */
export async function dispatchWorkflow(file: string, { onceEvery = 0 } = {}): Promise<number> {
  const repo = process.env.ADMIN_GH_REPO || SITE.repo.replace(/^https?:\/\/github\.com\//, "");
  const token = workflowToken();
  if (!repo || !token || Date.now() - (last.get(file) ?? 0) < onceEvery) return 0;
  last.set(file, Date.now());
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/actions/workflows/${file}/dispatches`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      body: JSON.stringify({ ref: process.env.ADMIN_GH_BRANCH || "main" }),
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    return res.status;
  } catch {
    return 0;
  }
}
