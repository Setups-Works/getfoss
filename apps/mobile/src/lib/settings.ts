import { findLocale } from "@getfoss/shared/locales";
import { isPlatform, type PlatformId } from "@getfoss/shared/platforms";
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { Appearance, Platform } from "react-native";

export type ThemePref = "system" | "light" | "dark";
export interface Settings {
  theme: ThemePref;
  /** which platform's apps lead on Discover */
  first: PlatformId;
  accent: AccentName;
  links: LinkPref;
  /** anonymous install and download counts */
  stats: "on" | "off";
  /** LevelPlay ads, off when the user turns them off */
  ads: "on" | "off";
  /** a code from the shared LOCALES list */
  lang: string;
}

export type LinkPref = "app" | "browser";
/** Accent choices. "blue" is the website's own, from the shared theme. */
export const ACCENTS = {
  blue: null,
  green: { light: "#1E8E4A", dark: "#48C774" },
  purple: { light: "#7A3FD1", dark: "#A97BF0" },
  orange: { light: "#D96C00", dark: "#FF9B38" },
  red: { light: "#D13B45", dark: "#FF6B73" },
};
export type AccentName = keyof typeof ACCENTS;

const theme = Storage.getItemSync("theme");
const first = Storage.getItemSync("first") ?? "";
const accent = Storage.getItemSync("accent") ?? "";
let current: Settings = {
  theme: theme === "light" || theme === "dark" ? theme : "system",
  first: isPlatform(first) ? first : Platform.OS === "android" ? "android" : "ios",
  accent: Object.hasOwn(ACCENTS, accent) ? (accent as AccentName) : "blue",
  links: Storage.getItemSync("links") === "browser" ? "browser" : "app",
  stats: Storage.getItemSync("stats") === "off" ? "off" : "on",
  ads: Storage.getItemSync("ads") === "off" ? "off" : "on",
  lang: findLocale(Storage.getItemSync("lang"))?.code ?? "en",
};

/** Overrides the colour scheme for the whole app, native bars and glass included. */
const apply = (t: ThemePref) => Appearance.setColorScheme(t === "system" ? "unspecified" : t);
apply(current.theme);

const listeners = new Set<() => void>();
export const subscribeSettings = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

export function setSetting<K extends keyof Settings>(key: K, value: Settings[K]) {
  Storage.setItemSync(key, value);
  current = { ...current, [key]: value };
  if (key === "theme") apply(current.theme);
  listeners.forEach((f) => f());
}

export const getSettings = () => current;
export const useSettings = () => useSyncExternalStore(subscribeSettings, () => current);
