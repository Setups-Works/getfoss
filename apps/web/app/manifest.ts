import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${SITE.name}: the open-source app store`,
    short_name: SITE.name,
    description: SITE.tagline,
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0C85FF",
    categories: ["utilities", "productivity", "developer tools"],
    // lets Chrome on Android tell the site that the GetFoss app is installed
    related_applications: [{ platform: "play", id: "com.setupsworks.getfoss", url: "https://getfoss.space/get-app" }],
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
    shortcuts: [
      { name: "Android apps", url: "/platform/android" },
      { name: "Search", url: "/search" },
      { name: "Submit your app", url: "/submit" },
    ],
  };
}
