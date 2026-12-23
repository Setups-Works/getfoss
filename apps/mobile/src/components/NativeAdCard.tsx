import { radius } from "@getfoss/shared/theme";
import { type ReactElement, type ReactNode, useEffect, useState } from "react";
// plain Text: an advertiser's words must be shown as they are, never translated
import { Image, Platform, StyleSheet, Text, View } from "react-native";
import type { NativeAd } from "react-native-google-mobile-ads";
import { AdSlot, ads, useAds } from "@/lib/ads";
import { useTheme } from "@/lib/theme";
import { useNear } from "@/lib/useNear";

type Content = Pick<NativeAd, "headline" | "body" | "callToAction" | "advertiser" | "store"> & { icon: { url: string } | null };
type AssetName = "HEADLINE" | "BODY" | "CALL_TO_ACTION" | "ADVERTISER" | "STORE" | "ICON";

const SAMPLE: Content = { headline: "Sample native ad", body: "Expo Go can’t load AdMob. The built app shows a real test ad here.", callToAction: "Install", advertiser: "Preview", store: null, icon: null };

/** Tells the SDK which part of the ad a view shows. Only those parts are tappable. */
function Asset({ name, children }: { name: AssetName; children: ReactElement }) {
  return ads ? <ads.NativeAsset assetType={ads.NativeAssetType[name]}>{children}</ads.NativeAsset> : children;
}

function Frame({ ad, children }: { ad: NativeAd | null; children: ReactNode }) {
  return ads && ad ? <ads.NativeAdView nativeAd={ad}>{children}</ads.NativeAdView> : <View>{children}</View>;
}

/**
 * A native ad in the app's own card style, marked "Ad". The height is fixed, so nothing moves when it arrives.
 * It is requested only when its place is about to scroll into view.
 * Lists pass a `slot` they own, so a recycled row keeps its ad.
 */
export function NativeAdCard({ slot }: { slot?: AdSlot }) {
  const { c } = useTheme();
  const { ready } = useAds();
  const [own] = useState(() => new AdSlot());
  const source = slot ?? own;
  const { ref, near } = useNear(ready && !!ads);
  // undefined while loading, null when there is nothing to show
  const [ad, setAd] = useState<NativeAd | null | undefined>();

  useEffect(() => {
    if (!ready || !near || !ads) return;
    let gone = false;
    own.open();
    void source.load().then((x) => !gone && setAd(x));
    return () => {
      gone = true;
      own.close(); // a slot from a list is closed by the list
    };
  }, [ready, near, source, own]);

  if (!ready || (ads && ad === null)) return null;
  const card = [styles.card, { backgroundColor: c.surface }];
  if (ads && !ad) return <View ref={ref} collapsable={false} style={card} />;

  const x: Content = ad ?? SAMPLE;
  const from = x.advertiser || x.store;
  return (
    <Frame ad={ad ?? null}>
      <View style={card}>
        <View style={styles.row}>
          {ads ? <ads.NativeMediaView resizeMode="cover" style={styles.media} /> : <View style={[styles.media, { backgroundColor: c.surface2 }]} />}
          <View style={styles.words}>
            <View style={styles.line}>
              <Text style={[styles.badge, { color: c.text, borderColor: c.text2 }]}>Ad</Text>
              {from ? <Asset name={x.advertiser ? "ADVERTISER" : "STORE"}><Text numberOfLines={1} style={[styles.from, { color: c.text2 }]}>{from}</Text></Asset> : null}
            </View>
            <Asset name="HEADLINE"><Text numberOfLines={2} style={[styles.headline, { color: c.text }]}>{x.headline}</Text></Asset>
            {x.body ? <Asset name="BODY"><Text numberOfLines={3} style={[styles.body, { color: c.text2 }]}>{x.body}</Text></Asset> : null}
          </View>
        </View>
        <View style={styles.foot}>
          {x.icon ? <Asset name="ICON"><Image source={{ uri: x.icon.url }} style={styles.icon} /></Asset> : <View />}
          {x.callToAction ? <Asset name="CALL_TO_ACTION"><Text numberOfLines={1} style={[styles.action, { color: c.text, backgroundColor: c.surface3 }]}>{x.callToAction}</Text></Asset> : null}
        </View>
      </View>
    </Frame>
  );
}

const styles = StyleSheet.create({
  card: { height: 208, padding: 14, gap: 12, borderRadius: Platform.OS === "android" ? 28 : radius.card + 8, borderCurve: "continuous", overflow: "hidden" },
  row: { flexDirection: "row", gap: 14, height: 128 },
  // Google asks for at least 120 x 120 for video
  media: { width: 128, height: 128, aspectRatio: 1, borderRadius: 14, overflow: "hidden" },
  words: { flex: 1, gap: 4 },
  // the SDK draws its AdChoices mark in the top right corner
  line: { flexDirection: "row", alignItems: "center", gap: 6, paddingRight: 24 },
  badge: { fontSize: 11, fontWeight: "700", paddingHorizontal: 5, paddingVertical: 1, borderWidth: 1, borderRadius: 4 },
  from: { flexShrink: 1, fontSize: 12 },
  headline: { fontSize: 16, lineHeight: 20, fontWeight: "700" },
  body: { fontSize: 13, lineHeight: 18 },
  foot: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", height: 40 },
  icon: { width: 36, height: 36, borderRadius: 8 },
  action: { minWidth: 110, maxWidth: 220, lineHeight: 40, paddingHorizontal: 20, borderRadius: 20, overflow: "hidden", textAlign: "center", fontSize: 14, fontWeight: "600" },
});
