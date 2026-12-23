import { Text } from "@/components/Text";
import { Icon } from "@/components/Icon";
import { startAds } from "@/lib/ads";
import { useTheme } from "@/lib/theme";
import { radius } from "@getfoss/shared/theme";
import { Image } from "expo-image";
import Storage from "expo-sqlite/kv-store";
import { useEffect, useState } from "react";
import { Linking, Modal, Platform, Pressable, StyleSheet, View } from "react-native";

const KEY = "welcome-sheet";
const COOLDOWN = 7 * 24 * 3600 * 1000; // after "Maybe later", wait a week
const SITE = "getfoss.space";
const INSTAGRAM = "nitheesh.rajendran";

/** Not shown again once the visitor tapped one of the buttons, or for a week after "Maybe later". */
function suppressed(): boolean {
  const v = Storage.getItemSync(KEY);
  if (!v) return false;
  if (v === "done") return true;
  return Date.now() - Number(v) < COOLDOWN;
}

async function openChrome() {
  const urls =
    Platform.OS === "android"
      ? [`intent://${SITE}#Intent;scheme=https;package=com.android.chrome;end`]
      : [`googlechromes://${SITE}`];
  for (const u of urls) {
    try { await Linking.openURL(u); return; } catch { /* Chrome is not installed */ }
  }
  Linking.openURL(`https://${SITE}`).catch(() => {});
}

async function openInstagram() {
  try { await Linking.openURL(`instagram://user?username=${INSTAGRAM}`); }
  catch { Linking.openURL(`https://instagram.com/${INSTAGRAM}`).catch(() => {}); }
}

/** A sheet that greets the user when the app starts: open the site in Chrome, follow on Instagram. */
export function WelcomeSheet() {
  const { c } = useTheme();
  const [open, setOpen] = useState(false);

  // after the splash has faded away
  useEffect(() => {
    if (suppressed()) return void startAds();
    const t = setTimeout(() => setOpen(true), 1600);
    return () => clearTimeout(t);
  }, []);

  // ads wait for this sheet to go, so Google's consent form never opens on top of it
  const close = (value: string) => { Storage.setItemSync(KEY, value); setOpen(false); setTimeout(startAds, 600); };
  const later = () => close(String(Date.now()));
  const done = (go: () => void) => () => { close("done"); go(); };

  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={later} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={later} accessibilityLabel="Close">
        <Pressable style={[styles.card, { backgroundColor: c.bg }]} onPress={() => {}}>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={later} hitSlop={8} style={[styles.x, { backgroundColor: c.surface2 }]}>
            <Text translate={false} style={[styles.xText, { color: c.text }]}>✕</Text>
          </Pressable>
          <View style={styles.badge}>
            <Icon name="star" size={38} color="#fff" />
          </View>
          <Text style={[styles.title, { color: c.text }]}>Welcome to GetFoss</Text>
          <Text style={[styles.body, { color: c.text2 }]}>
            Free and open source apps, straight from GitHub. Browse the full catalog on the web, and follow along for what is new.
          </Text>

          <Pressable accessibilityRole="button" onPress={done(openChrome)} style={({ pressed }) => [styles.btn, { backgroundColor: c.success, opacity: pressed ? 0.85 : 1 }]}>
            <Icon name="web" size={20} color="#fff" />
            <Text style={styles.btnText}>Open in Chrome</Text>
          </Pressable>

          <Pressable accessibilityRole="button" onPress={done(openInstagram)} style={({ pressed }) => [styles.btn, { backgroundColor: c.surface, opacity: pressed ? 0.85 : 1 }]}>
            <Image source={require("../../assets/icons/instagram.svg")} style={styles.igLogo} />
            <Text style={[styles.btnText, { color: c.text }]}>Follow on Instagram</Text>
          </Pressable>

          <Pressable accessibilityRole="button" onPress={later} style={({ pressed }) => [styles.btn, { backgroundColor: c.surface2, opacity: pressed ? 0.85 : 1 }]}>
            <Text style={[styles.btnText, { color: c.text }]}>Maybe later</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 420, borderRadius: 28, paddingHorizontal: 22, paddingTop: 32, paddingBottom: 22, alignItems: "center", gap: 12 },
  x: { position: "absolute", top: 14, right: 14, width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  xText: { fontSize: 16, fontWeight: "700" },
  badge: { width: 72, height: 72, borderRadius: 36, alignItems: "center", justifyContent: "center", backgroundColor: "#EFA82A" },
  title: { fontSize: 22, fontWeight: "800", marginTop: 8, textAlign: "center" },
  body: { fontSize: 15, lineHeight: 22, textAlign: "center", marginBottom: 8 },
  btn: { alignSelf: "stretch", minHeight: 54, borderRadius: radius.button + 6, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, paddingHorizontal: 16 },
  btnText: { color: "#fff", fontSize: 17, fontWeight: "700" },
  igLogo: { width: 26, height: 26 },
});
