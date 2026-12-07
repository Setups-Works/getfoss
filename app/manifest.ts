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
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
    shortcuts: [
      { name: "Android apps", url: "/platform/android" },
      { name: "Search", url: "/search" },
      { name: "Submit your app", url: "/submit" },
    ],
  };
}
