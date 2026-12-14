import { useT } from "@/lib/translate";
import { Text } from "@/components/Text";
import type { PlatformId } from "@getfoss/shared/platforms";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useRef, useState } from "react";
import { Platform, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, useWindowDimensions, View } from "react-native";

// The same slides as the website's home page.
const SLIDES: { over: string; title: string; cta: string; platform: PlatformId; bg: string }[] = [
  { over: "Welcome", title: "GetFoss: free and open-source apps, for every device you own", cta: "Start exploring", platform: "android", bg: "linear-gradient(135deg,#1453B8,#3F8CFF)" },
  { over: "Linux", title: "The best open-source desktop apps for Linux", cta: "Browse Linux", platform: "linux", bg: "linear-gradient(160deg,#3A2430,#8A3A2E 60%,#D9783A)" },
  { over: "Android", title: "Replace your closed-source apps with FOSS alternatives", cta: "Browse Android", platform: "android", bg: "linear-gradient(135deg,#2F7D32,#66B53F)" },
  { over: "Self-hosted", title: "Run your own services: web apps you can host anywhere", cta: "Browse web apps", platform: "web", bg: "linear-gradient(135deg,#5B2A9E,#A45BE0)" },
];
const GAP = 12;

export function Hero() {
  const t = useT();
  const { width } = useWindowDimensions();
  const slide = Math.min(width - 48, 520);
  const scroll = useRef<ScrollViewInstance>(null);
  const [index, setIndex] = useState(0);
  const go = (to: number) => {
    const next = (to + SLIDES.length) % SLIDES.length;
    setIndex(next);
    scroll.current?.scrollTo({ x: next * (slide + GAP) });
  };
  return (
    <View>
      <ScrollView
        ref={scroll}
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={slide + GAP}
        disableIntervalMomentum
        decelerationRate="fast"
        scrollEventThrottle={32}
        onScroll={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / (slide + GAP)))}
        contentContainerStyle={{ paddingHorizontal: 16, gap: GAP }}
      >
        {SLIDES.map((s, k) => (
          <View key={s.over} style={[styles.slide, { width: slide, experimental_backgroundImage: s.bg, opacity: k === index ? 1 : 0.55 }]}>
            <View style={styles.ring} />
            <View style={styles.disc} />
            <View style={styles.content}>
              <Text translate={false} style={styles.over}>{t(s.over).toUpperCase()}</Text>
              <Text style={styles.title}>{s.title}</Text>
              <Pressable accessibilityRole="button" style={styles.button} onPress={() => router.push({ pathname: "/browse", params: { platform: s.platform } })}>
                <Text style={styles.buttonText}>{s.cta}</Text>
              </Pressable>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[styles.arrows, { right: width - 16 - slide + 14 }]}>
        {([-1, 1] as const).map((step) => (
          <Pressable key={step} accessibilityRole="button" accessibilityLabel={step < 0 ? "Previous" : "Next"} style={styles.arrow} onPress={() => go(index + step)}>
            <SymbolView name={step < 0 ? { ios: "chevron.left", android: "chevron_left" } : { ios: "chevron.right", android: "chevron_right" }} size={16} tintColor="#000" />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  slide: { height: 188, borderRadius: Platform.OS === "android" ? 32 : 24, borderCurve: "continuous", overflow: "hidden", backgroundColor: "#1453B8" },
  ring: { position: "absolute", right: -130, top: -90, width: 280, height: 280, borderRadius: 140, borderWidth: 38, borderColor: "rgba(255,255,255,0.08)" },
  disc: { position: "absolute", right: 30, bottom: -100, width: 170, height: 170, borderRadius: 85, backgroundColor: "rgba(0,0,0,0.08)" },
  content: { flex: 1, padding: 18, alignItems: "flex-start", justifyContent: "flex-end" },
  over: { color: "rgba(255,255,255,0.85)", fontSize: 12, letterSpacing: 0.5 },
  title: { color: "#fff", fontSize: 18, lineHeight: 24, fontWeight: "600", marginTop: 6, marginBottom: 12 },
  button: { backgroundColor: "#fff", borderRadius: 12, paddingVertical: 8, paddingHorizontal: 16 },
  buttonText: { color: "#000", fontSize: 14, lineHeight: 20, fontWeight: "600" },
  // inside the current card, which stops short of the screen's right edge
  arrows: { position: "absolute", bottom: 18, flexDirection: "row", gap: 8 },
  arrow: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#fff", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" },
});
