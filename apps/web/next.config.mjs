/** @type {import('next').NextConfig} */
const prod = process.env.NODE_ENV === "production";
// Admin keeps a strict allow-list. Public pages must allow any https origin: Google AdSense does not
// support domain allow-lists (its scripts, frames and beacons come from many changing domains).
const common = ["default-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https:", "font-src 'self' data:", "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"];
const adminCsp = [...common, `script-src 'self' 'unsafe-inline'${prod ? "" : " 'unsafe-eval'"}`, "connect-src 'self'"].join("; ");
const siteCsp = [...common, "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:", "connect-src 'self' https:", "frame-src https:"].join("; ");

// language prefixes (/ta/about) show the same page; keep in step with lib/i18n.ts. Admin and API have none.
const LANGS = "en|zh-cn|zh-tw|hi|es|ar|fr|bn|pt|ru|ur|id|de|ja|mr|te|tr|ta|vi|ko";

const nextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@getfoss/shared"],
  async redirects() {
    return [{ source: "/:path*", has: [{ type: "host", value: "www.getfoss.space" }], destination: "https://getfoss.space/:path*", permanent: true }];
  },
  async rewrites() {
    return [
      { source: `/:lang(${LANGS})`, destination: "/" },
      { source: `/:lang(${LANGS})/:path((?!admin|api|_next).*)`, destination: "/:path" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: siteCsp },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), interest-cohort=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
      // Browsers asked for these on every page view (max-age=0) and made up about a tenth of all requests: let them keep a copy
      { source: "/icon.svg", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      { source: "/manifest.webmanifest", headers: [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }] },
      // Same for the app's release check: five minutes at Vercel's CDN, so no function runs for repeats
      { source: "/api/releases", headers: [{ key: "Vercel-CDN-Cache-Control", value: "s-maxage=300, stale-while-revalidate=600" }] },
      // The mobile app's read API: Vercel's CDN answers repeats for 5 minutes, so no function runs. Other hosts ignore it.
      { source: "/api/v1/:path((?!ping).*)", headers: [{ key: "Vercel-CDN-Cache-Control", value: "s-maxage=300, stale-while-revalidate=600" }] },
      { source: "/admin/:path*", headers: [{ key: "Content-Security-Policy", value: adminCsp }, { key: "Cross-Origin-Opener-Policy", value: "same-origin" }] },
    ];
  },
};
export default nextConfig;
