import { getExtras, getOverrides, EMPTY, type Overrides } from "./data";
import type { App } from "../github";
import { getFlagged, type FlaggedMap } from "../scans";

/**
 * In-memory snapshot of the admin data that the public site needs (hidden/featured/blocked apps, manually added apps).
 * `ensureRuntime()` refreshes it (at most every 20s) and is awaited at the top of every page/route that lists apps;
 * the sync catalog functions then read `runtime()`. Never throws: on any error the public site keeps working with the last snapshot.
 */
interface Snap { o: Overrides; extras: App[]; flagged: FlaggedMap; at: number }
let snap: Snap = { o: EMPTY, extras: [], flagged: {}, at: 0 };
let inflight: Promise<void> | null = null;

export const runtime = () => snap;

export function invalidateRuntime() {
  snap = { ...snap, at: 0 };
}

export async function ensureRuntime(): Promise<void> {
  if (Date.now() - snap.at < 20_000) return;
  inflight ??= (async () => {
    try {
      const [o, extras, flagged] = await Promise.all([getOverrides(), getExtras(), getFlagged()]);
      snap = { o, extras, flagged, at: Date.now() };
    } catch (e) {
      console.error("admin runtime refresh failed", e instanceof Error ? e.message : e);
      snap = { ...snap, at: Date.now() - 10_000 }; // retry in ~10s
    } finally {
      inflight = null;
    }
  })();
  await inflight;
}
