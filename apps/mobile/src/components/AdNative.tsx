import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { AdFrame } from "@/components/AdFrame";
import { adsAvailable, levelPlay, nativePlacement } from "@/lib/ads";

type NativeAd = InstanceType<NonNullable<typeof levelPlay>["LevelPlayNativeAd"]>;

/** A LevelPlay native ad (medium template). Renders nothing where ads are unavailable or fail to load. */
export function AdNative({ placement = nativePlacement }: { placement?: string }) {
  const [ad, setAd] = useState<NativeAd | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!adsAvailable || !levelPlay) return;
    const next = levelPlay.LevelPlayNativeAd.builder()
      .withPlacement(placement)
      .withListener({
        onAdLoaded: () => {},
        onAdLoadFailed: (_ad, e) => { console.warn("Native ad load failed", e); setFailed(true); },
        onAdClicked: () => {},
        onAdImpression: () => {},
      })
      .build();
    setAd(next);
    return () => next.destroyAd();
  }, [placement]);
  if (!adsAvailable || !levelPlay || !ad || failed) return null;
  const { LevelPlayNativeAdView, LevelPlayTemplateType } = levelPlay;
  return (
    <AdFrame><View style={styles.box}>
      <LevelPlayNativeAdView nativeAd={ad} templateType={LevelPlayTemplateType.Medium} style={styles.ad} onLayout={() => ad.loadAd()} />
    </View></AdFrame>
  );
}

const styles = StyleSheet.create({ box: { alignItems: "center", paddingVertical: 8 }, ad: { width: "100%", maxWidth: 400, height: 300 } });
