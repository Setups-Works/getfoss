import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { AppState, Platform, TurboModuleRegistry } from "react-native";
import type * as Sdk from "react-native-google-mobile-ads";
import type { NativeAd } from "react-native-google-mobile-ads";
import { DAY, recentClicks, tooMany } from "./adClicks";

// Google AdMob, banner and native formats only. Kept clear of invalid traffic:
//  - only release builds made from a version tag use the real units (see .github/workflows/android.yml);
//    Expo Go, development builds and every other APK get Google's test ads
//  - a phone that taps ads too often stops seeing them for a day (adClicks.ts)
//  - nothing is requested until Google's consent SDK allows it, from this start or an earlier one
//  - a failed request is not repeated until the user comes back to the app, minutes apart; no loaded ad is refreshed from code
//  - ads never sit beside download buttons, and pages on restricted topics have none

/**
 * The real ad unit ids from AdMob. They are public: every copy of the app carries them. The matching app ids
 * (the ones with a ~) are in app.json. iOS has none yet, so a release there would show no ads.
 */
const LIVE = {
  android: { banner: "ca-app-pub-6621171335214437/5440094437", native: "ca-app-pub-6621171335214437/8210241355" },
  ios: { banner: "", native: "" },
};

/** The SDK is native code: null in Expo Go, where importing it would crash. */
export const ads: typeof Sdk | null = TurboModuleRegistry.get("RNGoogleMobileAdsModule") ? require("react-native-google-mobile-ads") : null;

/** Expo Go shows sample ads of the same size instead, so placement can be checked there. */
export const adPreview = !ads && __DEV__;

const live = LIVE[Platform.OS === "ios" ? "ios" : "android"];
const testing = __DEV__ || process.env.EXPO_PUBLIC_ADS !== "live";
export const bannerUnit = () => (testing ? ads!.TestIds.BANNER : live.banner);
const nativeUnit = () => (testing ? ads!.TestIds.NATIVE : live.native);

interface State {
  /** consent is settled and the SDK has started */
  ready: boolean;
  /** the law where the user lives asks for a way to change the consent choice */
  choices: boolean;
  /** goes up when the user comes back to the app: places that got no ad may ask once more */
  round: number;
}
let state: State = { ready: adPreview, choices: false, round: 0 };
const listeners = new Set<() => void>();
const set = (next: Partial<State>) => {
  state = { ...state, ...next };
  listeners.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};
export const useAds = () => useSyncExternalStore(subscribe, () => state);

async function readConsent(sdk: typeof Sdk) {
  const info = await sdk.AdsConsent.getConsentInfo();
  set({ choices: info.privacyOptionsRequirementStatus === sdk.AdsConsentPrivacyOptionsRequirementStatus.REQUIRED });
  return info.canRequestAds;
}

const CLICKS = "ad-clicks";
const PAUSED = "ads-paused-until";

function paused() {
  const left = Number(Storage.getItemSync(PAUSED) ?? 0) - Date.now();
  return left > 0 && left <= DAY; // never longer than a day, whatever the phone's clock did
}

/** Why an ad did not arrive, for `adb logcat -s ReactNativeJS`. "No fill" means Google had none to give. */
export function logAdError(format: string, e: unknown) {
  const code = (e as { code?: unknown } | null)?.code;
  console.warn(`${format} ad not loaded${code ? ` [${String(code)}]` : ""}: ${e instanceof Error ? e.message : String(e)}`);
}

/** What became of an ad ("loaded", "shown", "reused"), in the same log. Loaded but never shown earns nothing. */
export const logAd = (format: string, event: string) => console.log(`${format} ad ${event}`);

/** Every ad reports its taps here. Past the limit, all ads go away at once. */
export function countAdClick() {
  const now = Date.now();
  const clicks = [...recentClicks(Storage.getItemSync(CLICKS), now), now];
  Storage.setItemSync(CLICKS, JSON.stringify(clicks));
  if (!tooMany(clicks, now)) return;
  Storage.setItemSync(PAUSED, String(now + DAY));
  dropSpares();
  started = false; // coming back to the app after the pause starts them again
  set({ ready: false });
}

let started = false;

/** Asks for consent where the law requires it, then starts the SDK. Called once the welcome sheet is out of the way. */
export async function startAds() {
  if (!ads || started) return;
  if (!testing && !(live.banner && live.native)) return;
  watchReturns();
  if (paused()) return;
  started = true;
  try {
    const consent = ads.AdsConsent.gatherConsent().catch((e) => logAdError("Consent", e));
    // As Google advises: a yes from an earlier session counts at once, so ads don't wait for the network on every start
    if (await readConsent(ads).catch(() => false)) await startSdk(ads);
    await consent;
    // offline, or no consent message set up in AdMob yet: the last known answer still counts
    const allowed = await readConsent(ads).catch(() => false);
    if (allowed || testing) await startSdk(ads);
    else {
      started = false; // asked again when the user comes back to the app
      set({ ready: false });
      console.warn("Ads not started: consent does not allow them");
    }
  } catch (e) {
    started = false; // the app works the same without ads
    logAdError("First", e);
  }
}

async function startSdk(sdk: typeof Sdk) {
  if (state.ready || paused()) return;
  await sdk.default().setRequestConfiguration({ maxAdContentRating: sdk.MaxAdContentRating.PG });
  await sdk.default().initialize();
  set({ ready: true });
}

const ROUND_GAP = 3 * 60 * 1000;
let watching = false;

/** The first start may be offline and a place may get no ad: both get another try when the user comes back to the app. */
function watchReturns() {
  if (watching) return;
  watching = true;
  let last = Date.now();
  AppState.addEventListener("change", (now) => {
    if (now !== "active") return;
    if (state.ready) {
      if (Date.now() - last < ROUND_GAP) return;
    } else if (started) return; // still starting
    last = Date.now();
    set({ round: state.round + 1 }); // first, so places know that a late start is not the app's opening
    if (!state.ready) void startAds();
  });
}

/** Google's form for changing the consent choice. */
export async function showAdChoices() {
  if (!ads) return;
  await ads.AdsConsent.showPrivacyOptionsForm().catch(() => {});
  dropSpares(); // they were requested under the earlier choice
  const allowed = await readConsent(ads).catch(() => false);
  if (!allowed && !testing) {
    started = false;
    set({ ready: false });
  } else if (!state.ready) await startAds();
}

const FRESH = 55 * 60 * 1000; // Google drops native ads that were not shown within an hour

interface Loaded {
  ad: NativeAd;
  /** when it was requested */
  at: number;
  /** Google counted its impression, or it was tapped: it must not be used again */
  used: boolean;
}

// Ads that arrived but were never seen, because their screen closed first. The next place shows one of these
// instead of requesting another, so fewer ads go to waste.
const MAX_SPARES = 3;
let spares: Loaded[] = [];
/** Goes up when the spares are dropped, so an ad requested before that is not kept either. */
let era = 0;

function dropSpares() {
  era++;
  spares.forEach((x) => x.ad.destroy());
  spares = [];
}

const usable = (x: Loaded) => !x.used && Date.now() - x.at < FRESH;

function takeSpare() {
  spares.filter((x) => !usable(x)).forEach((x) => x.ad.destroy());
  spares = spares.filter(usable);
  return spares.shift(); // the oldest first, before it goes stale
}

/** Keeps an ad nobody saw for the next place, and destroys any other. */
function release(x: Loaded, from: number) {
  if (from !== era || !usable(x) || spares.length >= MAX_SPARES) return x.ad.destroy();
  spares.push(x);
}

async function requestNative(sdk: typeof Sdk): Promise<Loaded | null> {
  const at = Date.now();
  try {
    const ad = await sdk.NativeAd.createForAdRequest(nativeUnit(), { aspectRatio: sdk.NativeMediaAspectRatio.LANDSCAPE, startVideoMuted: true });
    const loaded: Loaded = { ad, at, used: false };
    ad.addAdEventListener(sdk.NativeAdEventType.IMPRESSION, () => {
      loaded.used = true;
      logAd("Native", "shown");
    });
    ad.addAdEventListener(sdk.NativeAdEventType.CLICKED, () => {
      loaded.used = true;
      countAdClick();
    });
    logAd("Native", "loaded");
    return loaded;
  } catch (e) {
    // no ad to show right now: the place closes up
    logAdError("Native", e);
    return null;
  }
}

/** One place for a native ad. It keeps its ad while a list recycles the row, so scrolling back costs no new request. */
export class AdSlot {
  private request?: Promise<Loaded | null>;
  private at = 0;
  private era = 0;
  /** the round in which it got no ad */
  private missed?: number;

  async load(): Promise<NativeAd | null> {
    if (!ads) return null;
    if (this.request && Date.now() - this.at > FRESH) this.close();
    if (this.missed !== undefined && this.missed !== state.round) this.request = undefined;
    if (!this.request) {
      this.missed = undefined;
      const spare = takeSpare();
      if (spare) logAd("Native", "reused");
      this.at = spare?.at ?? Date.now();
      this.era = era;
      this.request = spare ? Promise.resolve(spare) : requestNative(ads);
    }
    const loaded = await this.request;
    if (!loaded) this.missed ??= state.round;
    return loaded?.ad ?? null;
  }

  /** Gives the ad up. One that nobody saw, or that is still on its way, goes to the next place that asks. */
  close() {
    const from = this.era;
    void this.request?.then((x) => x && release(x, from));
    this.request = undefined;
  }
}

const NOTICE = "ads-notice";
export const noticeSeen = () => Storage.getItemSync(NOTICE) === "1";
export const closeNotice = () => Storage.setItemSync(NOTICE, "1");
