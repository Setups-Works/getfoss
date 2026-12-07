import type { App } from "./github";
import { PLATFORM_ORDER, type PlatformId } from "./platforms";

const TOPIC_MAP: [RegExp, PlatformId][] = [
  [/android/, "android"],
  [/^ios|iphone|ipad/, "ios"],
  [/windows|win32/, "windows"],
  [/macos|osx/, "macos"],
  [/linux/, "linux"],
  [/self-hosted|selfhosted|webapp|web-app/, "web"],
];

/** Which platform an app is "for", used to pick the placeholder icon. */
export function appPlatform(app: Pick<App, "downloads" | "topics">, hint?: PlatformId): PlatformId | undefined {
  if (hint) return hint;
  const fromDl = PLATFORM_ORDER.find((p) => app.downloads?.[p]);
  if (fromDl) return fromDl;
  for (const [re, id] of TOPIC_MAP) if (app.topics.some((t) => re.test(t))) return id;
  return undefined;
}

/** Platform colours: placeholder tiles and the app-page cover when there is no icon. */
export const PLATFORM_BG: Record<string, string> = {
  android: "linear-gradient(145deg,#4BE08F,#1E9E5A)",
  ios: "linear-gradient(145deg,#5AC8FA,#0A84FF)",
  windows: "linear-gradient(145deg,#4CC2FF,#0A62C8)",
  macos: "linear-gradient(145deg,#A2AEBF,#566174)",
  linux: "linear-gradient(145deg,#FFC94D,#E08A00)",
  web: "linear-gradient(145deg,#A45BE0,#5B2A9E)",
};
