/** @type {import('next').NextConfig} */
const prod = process.env.NODE_ENV === "production";
// Admin keeps a strict allow-list. Public pages must allow any https origin: Google AdSense does not
// support domain allow-lists (its scripts, frames and beacons come from many changing domains).
const common = ["default-src 'self'", "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob: https:", "font-src 'self' data:", "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"];
const adminCsp = [...common, `script-src 'self' 'unsafe-inline'${prod ? "" : " 'unsafe-eval'"}`, "connect-src 'self'"].join("; ");
const siteCsp = [...common, "script-src 'self' 'unsafe-inline' 'unsafe-eval' https:", "connect-src 'self' https:", "frame-src https:"].join("; ");

const nextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@getfoss/shared"],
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
      { source: "/admin/:path*", headers: [{ key: "Content-Security-Policy", value: adminCsp }, { key: "Cross-Origin-Opener-Policy", value: "same-origin" }] },
    ];
  },
};
export default nextConfig;
