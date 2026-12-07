import { useCallback, useEffect, useState } from "react";

// The live site by default. To use `npm run dev` instead, set EXPO_PUBLIC_API_URL to this computer's address.
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? "https://getfoss.space";

export async function get<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(API_URL + path, { signal });
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error ?? `The server answered ${res.status}.`);
  }
  return res.json();
}

/** POSTs JSON and returns the server's answer, error answers included. */
export async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(API_URL + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return res.json();
}

/** Loads `path`; pass null to load nothing. */
export function useApi<T>(path: string | null) {
  const [state, setState] = useState<{ path: string | null; data?: T; error?: string }>({ path: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return;
    const ctl = new AbortController();
    get<T>(path, ctl.signal)
      .then((data) => setState({ path, data }))
      .catch((e: Error) => {
        if (!ctl.signal.aborted) setState({ path, error: e.message });
      });
    return () => ctl.abort();
  }, [path, attempt]);
  const retry = useCallback(() => {
    setState({ path: null });
    setAttempt((n) => n + 1);
  }, []);
  const current = state.path === path;
  return { data: current ? state.data : undefined, error: current ? state.error : undefined, retry };
}

/** Like useApi, for a paged list: call `more` when the list reaches its end. */
export function usePaged<T extends { apps: unknown[]; end: boolean; total: number }>(path: string | null) {
  const [page, setPage] = useState({ path, n: 1 });
  const n = page.path === path ? page.n : 1;
  const [acc, setAcc] = useState<{ path: string | null; pages: T[] }>({ path, pages: [] });
  const { data, error, retry } = useApi<T>(path ? `${path}&page=${n}` : null);
  useEffect(() => {
    if (!data) return;
    setAcc((prev) => {
      const pages = prev.path === path ? prev.pages.slice(0, n - 1) : [];
      return { path, pages: [...pages, data] };
    });
  }, [data, path, n]);
  const pages = acc.path === path ? acc.pages : [];
  const last = pages[pages.length - 1];
  const more = useCallback(() => {
    if (last && !last.end && pages.length === n) setPage({ path, n: n + 1 });
  }, [last, pages.length, n, path]);
  return {
    apps: pages.flatMap((p) => p.apps) as T["apps"],
    total: last?.total,
    loading: !!path && !last && !error,
    error,
    retry,
    more,
  };
}
