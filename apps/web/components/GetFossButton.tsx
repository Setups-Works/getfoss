"use client";
import Link from "@/components/Link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { appLink, canHandOff } from "./ApkLink";
import { Icon } from "./Icon";
import { LogoMark } from "./Sidebar";

// the browser lands here when it tried to open GetFoss and the app is not installed
const MISSING = "#get-app";

type Device = "android" | "ios" | "computer";

/**
 * True when Chrome on Android says GetFoss is installed. It can only tell on the live site, for an app
 * that names the site back (see the app's asset_statements); anywhere else this stays false.
 */
function useInstalled() {
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
    nav.getInstalledRelatedApps?.().then((apps) => setInstalled(apps.length > 0), () => {});
  }, []);
  return installed;
}

/**
 * The button reads "Open in GetFoss" when the app is known to be there. Otherwise it tries the app, and
 * if that isn't possible brings up a sheet with just the choices that make sense on this device.
 */
export function GetFossButton({ repo, name, url }: { repo: string; name: string; url: string }) {
  const installed = useInstalled();
  // "missing": the browser found no app. "unknown": this device or browser cannot say.
  const [sheet, setSheet] = useState<"missing" | "unknown" | null>(null);
  const [device, setDevice] = useState<Device>("computer");

  useEffect(() => {
    const ua = navigator.userAgent;
    setDevice(/Android/.test(ua) ? "android" : /iPhone|iPad|iPod/.test(ua) ? "ios" : "computer");
  }, []);

  useEffect(() => {
    const check = () => {
      if (location.hash !== MISSING) return;
      history.replaceState(null, "", location.pathname + location.search);
      setSheet("missing");
    };
    check();
    addEventListener("hashchange", check);
    return () => removeEventListener("hashchange", check);
  }, []);

  useEffect(() => {
    if (!sheet) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && setSheet(null);
    addEventListener("keydown", key);
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      removeEventListener("keydown", key);
      document.body.style.overflow = before;
    };
  }, [sheet]);

  const open = () => {
    if (canHandOff()) location.href = appLink(repo, `${location.origin}${location.pathname}${location.search}${MISSING}`);
    // a computer, an iPhone or another browser cannot tell whether the app is there
    else setSheet("unknown");
  };

  return (
    <>
      <button type="button" className="btn-2" onClick={open} aria-haspopup="dialog">
        <LogoMark size={22} />{installed ? "Open in GetFoss" : "Download with GetFoss app"}
      </button>
      {sheet && createPortal(
        <div className="modal-bg sheet" onMouseDown={(e) => e.target === e.currentTarget && setSheet(null)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Get the GetFoss app">
            <div className="modal-h">
              <h2>Get the GetFoss app</h2>
              <button type="button" className="modal-x" onClick={() => setSheet(null)} aria-label="Close"><Icon n="close" /></button>
            </div>
            <div className="modal-b">
              {device === "ios" ? (
                <p>GetFoss installs apps on Android only. Open this page on an Android phone.</p>
              ) : (
                <>
                  <p>
                    {device === "android" ? `Get GetFoss to install ${name}, update it and remove it from one place.` : `Download ${name} in GetFoss on your Android phone to install it, update it and remove it from one place.`}
                  </p>
                  {/* an Android browser that cannot say may well have the app already */}
                  {device === "android" && sheet === "unknown" && <a className="btn-dl" href={`getfoss://app/${repo}?download=1`}><LogoMark size={20} />Open in GetFoss</a>}
                  <Link className={device === "android" && sheet === "unknown" ? "btn-2" : "btn-dl"} href="/get-app?download=1"><Icon n="download" size={20} />Download GetFoss app</Link>
                  <a className="btn-2" href={url}>Download only the APK</a>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
