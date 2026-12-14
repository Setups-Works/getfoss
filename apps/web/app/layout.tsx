import type { Metadata } from "next";
import "./globals.css";
import { SITE } from "@/lib/site";
import { getSettings } from "@/lib/admin/settings";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#ffffff" }, { media: "(prefers-color-scheme: dark)", color: "#0b0b0f" }],
} as const;

const base: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: "GetFoss: free and open-source apps", template: "%s — GetFoss" },
  description: "Discover and download free, open-source apps for Android, iOS, Windows, macOS, Linux and the web. Direct download links from each project's GitHub releases.",
  applicationName: SITE.name,
  keywords: ["open source apps", "free software", "FOSS", "Android APK", "Windows apps", "macOS apps", "Linux apps", "self-hosted", "GitHub releases", "app store"],
  alternates: { canonical: "/", types: { "application/rss+xml": [{ url: "/feed.xml", title: "GetFoss: recently updated apps" }] } },
  authors: [{ name: "Nitheesh Rajendran", url: "https://github.com/nitheeshdr" }, { name: "Setups Works", url: "https://github.com/Setups-Works" }],
  creator: "Setups Works",
  publisher: "Setups Works",
  formatDetection: { telephone: false, email: false, address: false },
  openGraph: { type: "website", siteName: SITE.name, locale: "en_US", url: "/", images: ["/og.png"] },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 } },
  category: "technology",
};

/** Adds the Search Console / Bing / AdSense verification tags the admin saved. */
export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    ...base,
    ...(s.googleVerify ? { verification: { google: s.googleVerify } } : {}),
    other: {
      ...(s.bingVerify ? { "msvalidate.01": s.bingVerify } : {}),
      ...(s.adsense ? { "google-adsense-account": s.adsense } : {}),
    },
  };
}

const themeScript = `try{var t=localStorage.getItem('theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;if(Date.now()-localStorage.getItem('gf-sponsor-bar')<6048e5)document.documentElement.dataset.nobar=''}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body>{children}</body>
    </html>
  );
}
