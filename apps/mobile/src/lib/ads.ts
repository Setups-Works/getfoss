import Constants from "expo-constants";
import { Platform } from "react-native";
import { getSettings } from "@/lib/settings";

// Unity LevelPlay (ironSource) ads. Keys come from EXPO_PUBLIC_LEVELPLAY_* (see .env.example).
// The SDK is native: it does not exist in Expo Go, so everything here quietly does nothing there.
const ios = Platform.OS === "ios";
const KEYS = {
  app: (ios ? process.env.EXPO_PUBLIC_LEVELPLAY_APP_KEY_IOS : process.env.EXPO_PUBLIC_LEVELPLAY_APP_KEY_ANDROID) ?? "",
  banner: (ios ? process.env.EXPO_PUBLIC_LEVELPLAY_BANNER_IOS : process.env.EXPO_PUBLIC_LEVELPLAY_BANNER_ANDROID) ?? "",
};
export const bannerUnitId = KEYS.banner;
/** Native ads are tied to a placement made in the LevelPlay dashboard. */
export const nativePlacement = process.env.EXPO_PUBLIC_LEVELPLAY_NATIVE_PLACEMENT ?? "DefaultNativeAd";

type LP = typeof import("unity-levelplay-mediation");
let sdk: LP | null = null;
try {
  if (Constants.executionEnvironment !== "storeClient" && KEYS.app) sdk = require("unity-levelplay-mediation");
} catch {
  sdk = null;
}
export const adsAvailable = sdk !== null;
export const levelPlay = sdk;

let started = false;
let ready = false;
const waiting: (() => void)[] = [];

/** Starts the SDK once. */
export function initAds() {
  if (!sdk || started) return;
  started = true;
  const { LevelPlay, LevelPlayInitRequest } = sdk;
  const request = LevelPlayInitRequest.builder(KEYS.app).build();
  LevelPlay.init(request, {
    onInitSuccess: () => {
      ready = true;
      waiting.splice(0).forEach((run) => run());
    },
    onInitFailed: (e) => console.warn("LevelPlay init failed", e),
  }).catch((e: unknown) => console.warn("LevelPlay init error", e));
}

/** Runs once the SDK is up (immediately if it already is). */
export function whenAdsReady(run: () => void) {
  if (ready) run();
  else waiting.push(run);
}
