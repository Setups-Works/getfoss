import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { ads, bannerUnit, countAdClick, useAds } from "@/lib/ads";
import { useTheme } from "@/lib/theme";

const SIZES = {
  LARGE_BANNER: { width: 320, height: 100 },
  MEDIUM_RECTANGLE: { width: 300, height: 250 },
};

/** A banner inside the page. Its height is fixed up front, so content never jumps under a finger. */
export function BannerSlot({ size }: { size: keyof typeof SIZES }) {
  const { c } = useTheme();
  const { ready } = useAds();
  const [empty, setEmpty] = useState(false);
  if (!ready || empty) return null;
  return (
    <View style={styles.slot}>
      <Text style={[styles.label, { color: c.text2 }]}>Advertisement</Text>
      <View style={[SIZES[size], styles.box, { backgroundColor: c.surface }]}>
        {ads
          ? <ads.BannerAd unitId={bannerUnit()} size={ads.BannerAdSize[size]} onAdClicked={countAdClick} onAdFailedToLoad={() => setEmpty(true)} />
          : <Text translate={false} style={{ color: c.text2, fontSize: 14 }}>{`Sample banner ${SIZES[size].width}×${SIZES[size].height}`}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: "center", gap: 6, paddingVertical: 12 },
  label: { fontSize: 12 },
  box: { alignItems: "center", justifyContent: "center", overflow: "hidden" },
});
