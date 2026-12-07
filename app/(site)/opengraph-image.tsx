import { ogImage, OG_SIZE } from "@/lib/og";

export const alt = "GetFoss: free open-source apps for every platform";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    title: "GetFoss",
    sub: "Free, open-source apps for every device",
    desc: "Android · iOS · Windows · macOS · Linux · Web. Direct downloads from each project's GitHub releases.",
    footer: "No ads · no tracking",
  });
}
