import type { AppSummary } from "@getfoss/shared/api";
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { AppState, Linking, ToastAndroid } from "react-native";
import Installer, { type PackageDetails } from "../../modules/apk-installer";
import { countDownload } from "./stats";

// The app manager: what GetFoss has downloaded and installed on this phone.
// Everything stays on the device. Android confirms each install and removal itself.

export type AppRef = Pick<AppSummary, "owner" | "name"> & Partial<Pick<AppSummary, "icon" | "platform">>;

interface Saved {
  app: AppRef;
  /** the release being downloaded or waiting to be installed */
  tag?: string;
  downloadId?: string;
  /** GitHub's fingerprint of the file, and whether the download matched it */
  sha256?: string;
  verified?: boolean;
  /** read from the APK once it has arrived */
  packageName?: string;
  versionCode?: string;
  /** the release that is installed */
  installedTag?: string;
}

export interface Install extends Saved {
  phase: "none" | "downloading" | "checking" | "ready" | "failed" | "installed";
  /** 0 to 1, while downloading */
  progress: number;
  bytes: number;
  total: number;
  installed: PackageDetails | null;
}

/** false on iOS and in Expo Go, where files open in the browser as before */
export const canManage = !!Installer;

const KEY = "installs";
let saved: Record<string, Saved> = JSON.parse(Storage.getItemSync(KEY) ?? "{}");
let current: Record<string, Install> = {};
const listeners = new Set<() => void>();
const startedNow = new Set<string>(); // install these by themselves once they arrive
const checking = new Set<string>(); // download ids being fingerprinted
let timer: ReturnType<typeof setTimeout> | undefined;

const keep = () => Storage.setItemSync(KEY, JSON.stringify(saved));

/** Reads the downloads and the installed apps again. */
export function refresh() {
  if (!Installer) return;
  const next: Record<string, Install> = {};
  let busy = false;
  for (const [repo, entry] of Object.entries(saved)) {
    const s = { ...entry };
    let phase: Install["phase"] = "none";
    let bytes = 0;
    let total = 0;
    let finished: string | undefined;
    if (s.downloadId) {
      const status = Installer.status(s.downloadId);
      if (status.state === "missing") delete s.downloadId;
      else {
        ({ bytes, total } = status);
        if (status.state === "running") phase = "downloading";
        else if (status.state === "failed") phase = "failed";
        else if (status.state === "done") {
          s.packageName = status.packageName;
          s.versionCode = status.versionCode;
          if (s.sha256 && !s.verified && Installer.sha256) {
            phase = "checking"; // not offered for install until it matches
            verify(repo, s.downloadId, s.sha256);
          } else {
            phase = "ready";
            finished = s.downloadId;
          }
        }
      }
    }
    const installed = s.packageName ? Installer.installed(s.packageName) : null;
    if (installed && s.downloadId && phase === "ready" && installed.versionCode === s.versionCode) {
      // the new version is on the phone: drop the file
      Installer.remove(s.downloadId);
      delete s.downloadId;
      s.installedTag = s.tag;
      finished = undefined;
    }
    if (!s.downloadId && installed) phase = "installed";
    busy ||= phase === "downloading";
    if (phase === "none") {
      delete saved[repo]; // cancelled or uninstalled: forget it
      continue;
    }
    saved[repo] = s;
    next[repo] = { ...s, phase, progress: total > 0 ? bytes / total : 0, bytes, total, installed };
    if (finished && startedNow.delete(repo) && AppState.currentState === "active") install(repo, next[repo]);
  }
  keep();
  current = next;
  listeners.forEach((f) => f());
  clearTimeout(timer);
  if (busy) timer = setTimeout(refresh, 500);
}

/** Deletes a download that is not the file GitHub published. */
function verify(repo: string, id: string, expected: string) {
  if (checking.has(id)) return;
  checking.add(id);
  const reject = (message: string) => {
    Installer?.remove(id);
    startedNow.delete(repo);
    ToastAndroid.show(message, ToastAndroid.LONG);
  };
  Installer!.sha256!(id)
    .then(
      (got) => {
        if (saved[repo]?.downloadId !== id) return; // cancelled meanwhile
        if (got === expected) saved[repo].verified = true;
        else reject("Deleted: the file does not match GitHub’s fingerprint");
      },
      () => reject("Deleted: the downloaded file could not be checked"),
    )
    .finally(() => {
      checking.delete(id);
      refresh();
    });
}

/**
 * Downloads a release file. APKs are managed here; anything else opens in the browser.
 * With `sha256`, an APK is only installed if it matches.
 */
export function download(app: AppRef, url: string, sha256?: string) {
  countDownload(url);
  const match = url.match(/^https:\/\/github\.com\/[^/]+\/[^/]+\/releases\/download\/([^/]+)\/([^/?]+\.apk)$/i);
  if (!Installer || !match) return void Linking.openURL(url);
  const repo = `${app.owner}/${app.name}`;
  const old = saved[repo];
  if (old?.downloadId) Installer.remove(old.downloadId);
  try {
    const downloadId = Installer.download(url, `${app.owner}-${decodeURIComponent(match[2])}`, app.name);
    saved[repo] = { ...old, app: { ...old?.app, ...app }, tag: decodeURIComponent(match[1]), downloadId, sha256, verified: false };
    startedNow.add(repo);
    refresh();
  } catch {
    ToastAndroid.show("Could not start the download", ToastAndroid.SHORT);
  }
}

export function install(repo: string, item: Install | undefined = current[repo]) {
  if (!Installer || !item?.downloadId) return;
  if (!Installer.canInstall()) {
    ToastAndroid.show("Allow GetFoss to install apps, then tap Install", ToastAndroid.LONG);
    return Installer.allowInstalls();
  }
  Installer.install(item.downloadId);
}

/** Cancels a download, or deletes a downloaded file that was not installed. */
export function cancel(repo: string) {
  const s = saved[repo];
  if (!Installer || !s?.downloadId) return;
  Installer.remove(s.downloadId);
  delete s.downloadId;
  startedNow.delete(repo);
  refresh();
}

export const uninstall = (packageName: string) => Installer?.uninstall(packageName);

export function openApp(packageName: string) {
  if (!Installer?.open(packageName)) ToastAndroid.show("This app has nothing to open", ToastAndroid.SHORT);
}

/** An app GetFoss did not install itself, found by its Play Store package name. */
export const findInstalled = (packageName: string) => Installer?.installed(packageName) ?? null;

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

export const installOf = (repo: string): Install | undefined => current[repo];

export const useInstalls = () => useSyncExternalStore(subscribe, () => current);

if (Installer) {
  refresh();
  // coming back from Android's installer or uninstaller
  AppState.addEventListener("change", (state) => state === "active" && refresh());
}
