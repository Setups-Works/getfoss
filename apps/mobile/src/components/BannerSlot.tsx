import { StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { ads, bannerUnit, countAdClick, logAd, logAdError } from "@/lib/ads";
import { useTheme } from "@/lib/theme";
import { useAdPlace } from "@/lib/useAdPlace";
import { useNear } from "@/lib/useNear";

const SIZES = {
  LARGE_BANNER: { width: 320, height: 100 },
  MEDIUM_RECTANGLE: { width: 300, height: 250 },
};

/** A banner inside the page. Without an ad it closes up (see useAdPlace). */
export function BannerSlot({ size }: { size: keyof typeof SIZES }) {
  const { open, ref, close } = useAdPlace();
  return open ? <Banner size={size} onEmpty={close} /> : <View ref={ref} collapsable={false} />;
}

/** Its height is fixed up front, so content never jumps under a finger. Requested only when about to scroll into view. */
function Banner({ size, onEmpty }: { size: keyof typeof SIZES; onEmpty: () => void }) {
  const { c } = useTheme();
  const { ref, near } = useNear(!!ads);
  return (
    <View ref={ref} collapsable={false} style={styles.slot}>
      <Text style={[styles.label, { color: c.text2 }]}>Advertisement</Text>
      <View style={[SIZES[size], styles.box, { backgroundColor: c.surface }]}>
        {ads
          ? near && <ads.BannerAd unitId={bannerUnit()} size={ads.BannerAdSize[size]} onAdClicked={countAdClick} onAdLoaded={() => logAd("Banner", "loaded")} onAdImpression={() => logAd("Banner", "shown")} onAdFailedToLoad={(e) => { logAdError("Banner", e); onEmpty(); }} />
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
