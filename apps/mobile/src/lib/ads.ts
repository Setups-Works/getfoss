import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { Platform, TurboModuleRegistry } from "react-native";
import type * as Sdk from "react-native-google-mobile-ads";
import type { NativeAd } from "react-native-google-mobile-ads";
import { DAY, recentClicks, tooMany } from "./adClicks";

// Google AdMob, banner and native formats only. Kept clear of invalid traffic:
//  - only release builds made from a version tag use the real units (see .github/workflows/android.yml);
//    Expo Go, development builds and every other APK get Google's test ads
//  - a phone that taps ads too often stops seeing them for a day (adClicks.ts)
//  - nothing is requested before the consent step has finished
//  - a failed request is not repeated, and no ad is refreshed from code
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
}
let state: State = { ready: adPreview, choices: false };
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
export const logAdError = (format: string, e: unknown) => console.warn(`${format} ad not loaded: ${e instanceof Error ? e.message : String(e)}`);

/** Every ad reports its taps here. Past the limit, all ads go away at once. */
export function countAdClick() {
  const now = Date.now();
  const clicks = [...recentClicks(Storage.getItemSync(CLICKS), now), now];
  Storage.setItemSync(CLICKS, JSON.stringify(clicks));
  if (!tooMany(clicks, now)) return;
  Storage.setItemSync(PAUSED, String(now + DAY));
  set({ ready: false });
}

let started = false;

/** Asks for consent where the law requires it, then starts the SDK. Called once the welcome sheet is out of the way. */
export async function startAds() {
  if (!ads || started || paused()) return;
  if (!testing && !(live.banner && live.native)) return;
  started = true;
  try {
    // offline, or no consent message set up in AdMob yet: the last known answer still counts
    await ads.AdsConsent.gatherConsent().catch(() => {});
    const allowed = await readConsent(ads).catch(() => false);
    if (!allowed && !testing) {
      started = false; // asked again the next time a sheet closes or the app starts
      return;
    }
    await ads.default().setRequestConfiguration({ maxAdContentRating: ads.MaxAdContentRating.PG });
    await ads.default().initialize();
    set({ ready: true });
  } catch {
    started = false; // the app works the same without ads
  }
}

/** Google's form for changing the consent choice. */
export async function showAdChoices() {
  if (!ads) return;
  await ads.AdsConsent.showPrivacyOptionsForm().catch(() => {});
  const allowed = await readConsent(ads).catch(() => false);
  if (!allowed && !testing) {
    started = false;
    set({ ready: false });
  } else if (!state.ready) await startAds();
}

const FRESH = 55 * 60 * 1000; // Google drops native ads that were not shown within an hour

/** One place for a native ad. It keeps its ad while a list recycles the row, so scrolling back costs no new request. */
export class AdSlot {
  private request?: Promise<NativeAd | null>;
  private closed = false;
  private at = 0;

  load(): Promise<NativeAd | null> {
    if (this.request && Date.now() - this.at > FRESH) {
      this.close();
      this.open();
    }
    if (!this.request) {
      this.at = Date.now();
      this.request = this.fetch();
    }
    return this.request;
  }

  private async fetch() {
    if (!ads) return null;
    try {
      const ad = await ads.NativeAd.createForAdRequest(nativeUnit(), { aspectRatio: ads.NativeMediaAspectRatio.LANDSCAPE, startVideoMuted: true });
      if (!this.closed) {
        ad.addAdEventListener(ads.NativeAdEventType.CLICKED, countAdClick);
        return ad;
      }
      ad.destroy();
    } catch (e) {
      // no ad to show right now: the place closes up
      logAdError("Native", e);
    }
    return null;
  }

  close() {
    this.closed = true;
    void this.request?.then((ad) => ad?.destroy());
    this.request = undefined;
  }

  /** Ready for use again after close(). */
  open() {
    this.closed = false;
  }
}

const NOTICE = "ads-notice";
export const noticeSeen = () => Storage.getItemSync(NOTICE) === "1";
export const closeNotice = () => Storage.setItemSync(NOTICE, "1");
