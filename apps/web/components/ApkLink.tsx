"use client";

const APP_ID = "com.setupsworks.getfoss";

/** intent: links work in Chrome-based browsers on Android, not in Firefox or in-app web views. */
export function canHandOff() {
  const ua = navigator.userAgent;
  return /Android/.test(ua) && /Chrome\//.test(ua) && !/; wv\)|FBAN|FB_IAB|Instagram/.test(ua);
}

/** Opens this download in the GetFoss app; the browser goes to `fallback` if the app is not installed. */
export function appLink(repo: string, fallback: string) {
  return `intent://app/${repo}?download=1#Intent;scheme=getfoss;package=${APP_ID};S.browser_fallback_url=${encodeURIComponent(fallback)};end`;
}

/**
 * A link to an APK. On an Android phone it first offers the download to the GetFoss app: Chrome opens
 * the app if it is installed and otherwise goes on to the file itself. The href stays the file, so
 * other browsers, "open in new tab" and download counting work as before.
 */
export function ApkLink({ repo, url, children, ...rest }: { repo: string; url: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  function open(e: React.MouseEvent) {
    if (!canHandOff()) return;
    e.preventDefault();
    location.href = appLink(repo, url);
  }
  return (
    <a {...rest} href={url} onClick={open}>
      {children}
    </a>
  );
}
