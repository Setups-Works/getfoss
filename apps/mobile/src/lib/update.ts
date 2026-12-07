import type { ReleaseItem } from "@getfoss/shared/api";
import Constants from "expo-constants";
import { Alert } from "react-native";
import { get } from "./api";
import { canManage, download, install, installOf } from "./installs";

// GetFoss updates itself from its own GitHub releases. Android confirms the install.

const OWNER = "Setups-Works";
const NAME = "getfoss";
export const REPO_NAME = `${OWNER}/${NAME}`;
export const VERSION = Constants.expoConfig?.version ?? "dev";

export interface AppRelease { tag: string; url: string; newer: boolean }

const isNewer = (a: string, b: string) => {
  const x = a.split(".").map(Number);
  const y = b.split(".").map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (x[i] || 0) - (y[i] || 0);
    if (d) return d > 0;
  }
  return false;
};

/** The newest release that carries an Android app file, or null when there is none yet. */
export async function findRelease(): Promise<AppRelease | null> {
  const releases = await get<ReleaseItem[]>(`/api/releases?repo=${REPO_NAME}`);
  for (const r of releases) {
    const apk = !r.prerelease && r.downloads.find((d) => d.platform === "android");
    if (apk) return { tag: r.tag, url: apk.url, newer: isNewer(r.tag.replace(/^v/, ""), VERSION) };
  }
  return null;
}

/** Downloads the release and hands it to Android's installer. */
export function startUpdate({ tag, url }: AppRelease) {
  const item = installOf(REPO_NAME);
  if (item?.tag === tag && item.phase === "downloading") return;
  if (item?.tag === tag && item.phase === "ready") return install(REPO_NAME);
  download({ owner: OWNER, name: NAME, platform: "android" }, url);
}

/** Offers a newer version when the app starts. Only the built Android app can install it. */
export async function checkOnLaunch() {
  if (!canManage) return;
  try {
    const release = await findRelease();
    if (!release?.newer) return;
    Alert.alert(`GetFoss ${release.tag.replace(/^v/, "")} is available`, `You have ${VERSION}.`, [
      { text: "Later", style: "cancel" },
      { text: "Update", onPress: () => startUpdate(release) },
    ]);
  } catch {
    // offline: try again at the next start
  }
}
