"use client";
import { Fragment, useEffect, useState } from "react";
import { PLATFORM_ORDER } from "@/lib/platforms";

/** Which platform to put first: ?p= from the page you came from, else the visitor's own OS. */
export function wantedPlatform(p: string | null | undefined, ua: string): string | undefined {
  if (p && (PLATFORM_ORDER as string[]).includes(p)) return p;
  if (/iphone|ipad|ipod/i.test(ua)) return "ios";
  if (/android/i.test(ua)) return "android";
  if (/windows/i.test(ua)) return "windows";
  if (/mac os x|macintosh/i.test(ua)) return "macos";
  if (/linux|x11|cros/i.test(ua)) return "linux";
  return undefined;
}

/**
 * The page is built once for everyone, in its default order, and cached. This moves the visitor's own platform to the front
 * in the browser, after the page has loaded, so the server never has to look at who is asking.
 */
function useOrder(order: string[]) {
  const [want, setWant] = useState<string>();
  useEffect(() => setWant(wantedPlatform(new URLSearchParams(location.search).get("p"), navigator.userAgent)), []);
  return want && order.includes(want) ? [want, ...order.filter((x) => x !== want)] : order;
}

/** The big Download button: the first platform in the visitor's order. */
export function PrimaryDownload({ order, buttons }: { order: string[]; buttons: Record<string, React.ReactNode> }) {
  return <>{buttons[useOrder(order)[0]]}</>;
}

/** The rows of the direct-download list, the visitor's platform first. */
export function DownloadRows({ order, rows }: { order: string[]; rows: Record<string, React.ReactNode> }) {
  return <>{useOrder(order).map((p) => <Fragment key={p}>{rows[p]}</Fragment>)}</>;
}
