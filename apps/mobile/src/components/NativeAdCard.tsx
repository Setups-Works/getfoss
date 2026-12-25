import { radius } from "@getfoss/shared/theme";
import { type ReactElement, type ReactNode, useEffect, useEffectEvent, useState } from "react";
// plain Text: an advertiser's words must be shown as they are, never translated
import { Image, Platform, StyleSheet, Text, View } from "react-native";
import type { NativeAd } from "react-native-google-mobile-ads";
import { AdSlot, ads } from "@/lib/ads";
import { useTheme } from "@/lib/theme";
import { useAdPlace } from "@/lib/useAdPlace";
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
  const { open, ref, close } = useAdPlace();
  return open ? <Card slot={slot} onEmpty={close} /> : <View ref={ref} collapsable={false} />;
}

function Card({ slot, onEmpty }: { slot?: AdSlot; onEmpty: () => void }) {
  const { c } = useTheme();
  const [own] = useState(() => new AdSlot());
  const source = slot ?? own;
  const { ref, near } = useNear(!!ads);
  const [ad, setAd] = useState<NativeAd>();
  const nothing = useEffectEvent(onEmpty);

  useEffect(() => {
    if (!near || !ads) return;
    let gone = false;
    void source.load().then((x) => {
      if (gone) return;
      if (x) setAd(x);
      else nothing();
    });
    return () => {
      gone = true;
      own.close(); // a slot from a list is closed by the list
    };
  }, [near, source, own]);

  const card = [styles.card, { backgroundColor: c.surface }];
  if (ads && !ad) return <View ref={ref} collapsable={false} style={card} />;

  const x: Content = ad ?? SAMPLE;
  const from = x.advertiser || x.store;
  return (
    <Frame ad={ad ?? null}>
      <View style={card}>
        <View style={styles.row}>
          {x.icon ? <Asset name="ICON"><Image source={{ uri: x.icon.url }} style={styles.icon} /></Asset> : null}
          <View style={styles.words}>
            <Asset name="HEADLINE"><Text numberOfLines={1} style={[styles.headline, { color: c.text }]}>{x.headline}</Text></Asset>
            <View style={styles.line}>
              <Text style={[styles.badge, { color: c.text, borderColor: c.text2 }]}>Ad</Text>
              {from ? <Asset name={x.advertiser ? "ADVERTISER" : "STORE"}><Text numberOfLines={1} style={[styles.from, { color: c.text2 }]}>{from}</Text></Asset> : null}
            </View>
          </View>
        </View>
        {x.body ? <Asset name="BODY"><Text numberOfLines={2} style={[styles.body, { color: c.text2 }]}>{x.body}</Text></Asset> : null}
        {/* the whole picture, never cropped */}
        {ads ? <ads.NativeMediaView resizeMode="contain" style={styles.media} /> : <View style={[styles.media, { backgroundColor: c.surface2 }]} />}
        {x.callToAction ? <Asset name="CALL_TO_ACTION"><Text numberOfLines={1} style={[styles.action, { color: c.text, backgroundColor: c.surface3 }]}>{x.callToAction}</Text></Asset> : null}
      </View>
    </Frame>
  );
}

const styles = StyleSheet.create({
  card: { height: 378, padding: 14, gap: 10, borderRadius: Platform.OS === "android" ? 28 : radius.card + 8, borderCurve: "continuous", overflow: "hidden" },
  // the SDK draws its AdChoices mark in the top right corner
  row: { flexDirection: "row", alignItems: "center", gap: 12, height: 44, paddingRight: 24 },
  icon: { width: 44, height: 44, borderRadius: 10 },
  words: { flex: 1, gap: 4 },
  line: { flexDirection: "row", alignItems: "center", gap: 6 },
  badge: { fontSize: 11, fontWeight: "700", paddingHorizontal: 5, paddingVertical: 1, borderWidth: 1, borderRadius: 4 },
  from: { flexShrink: 1, fontSize: 12 },
  headline: { fontSize: 16, lineHeight: 20, fontWeight: "700" },
  body: { fontSize: 13, lineHeight: 18, height: 36 },
  // takes what is left; Google asks for at least 120 x 120 for video
  media: { flex: 1, minHeight: 180, borderRadius: 14, overflow: "hidden" },
  action: { lineHeight: 44, borderRadius: 22, overflow: "hidden", textAlign: "center", fontSize: 15, fontWeight: "700" },
});
