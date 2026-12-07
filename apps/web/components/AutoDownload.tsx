"use client";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { trackDownload } from "./Tracker";

/**
 * Starts the download when the page was reached through a "Download app" link (?download=1). A visit
 * from a search result or a shared link downloads nothing by itself.
 */
export function AutoDownload({ url }: { url: string }) {
  const asked = useSearchParams().get("download") === "1";
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!asked) return;
    // forget the request first, so reloading the page doesn't download again
    history.replaceState(null, "", location.pathname);
    // an iPhone or iPad cannot install an APK
    if (/iPhone|iPad|iPod/.test(navigator.userAgent)) return;
    setStarted(true);
    trackDownload(url);
    location.assign(url);
  }, [asked, url]);

  return started ? <p role="status">Your download has started. If it hasn’t, use the button above.</p> : null;
}
