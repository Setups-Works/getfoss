import { useCallback, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { AdFrame } from "@/components/AdFrame";
import { adsAvailable, bannerUnitId, levelPlay } from "@/lib/ads";

/** A LevelPlay banner. Renders nothing where ads are unavailable (Expo Go, no keys). */
export function AdBanner() {
  const ref = useRef<import("unity-levelplay-mediation").LevelPlayBannerAdViewMethods>(null);
  const load = useCallback(() => ref.current?.loadAd(), []);
  if (!adsAvailable || !levelPlay || !bannerUnitId) return null;
  const { LevelPlayBannerAdView, LevelPlayAdSize } = levelPlay;
  const size = LevelPlayAdSize.BANNER;
  return (
    <AdFrame><View style={styles.box}>
      <LevelPlayBannerAdView
        ref={ref}
        adUnitId={bannerUnitId}
        adSize={size}
        placementName="Discover"
        listener={{
          onAdLoaded: () => {},
          onAdLoadFailed: (e) => console.warn("Banner load failed", e),
          onAdDisplayed: () => {},
          onAdDisplayFailed: () => {},
          onAdClicked: () => {},
          onAdExpanded: () => {},
          onAdCollapsed: () => {},
          onAdLeftApplication: () => {},
        }}
        style={{ width: size.width, height: size.height }}
        onLayout={load}
      />
    </View></AdFrame>
  );
}

const styles = StyleSheet.create({ box: { alignItems: "center", paddingVertical: 8 } });
