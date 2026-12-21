import { Text } from "@/components/Text";
import { setSetting, useSettings } from "@/lib/settings";
import { useTheme } from "@/lib/theme";
import { radius } from "@getfoss/shared/theme";
import Storage from "expo-sqlite/kv-store";
import { useEffect, useSyncExternalStore } from "react";
import { Modal, Pressable, StyleSheet, Switch, View } from "react-native";

let visible = false;
const listeners = new Set<() => void>();
const set = (v: boolean) => { visible = v; listeners.forEach((f) => f()); };
/** Opens the "Ads" popup from anywhere (Settings, the label under each ad). */
export const openAdsSheet = () => set(true);

/** A popup where the user turns ads on or off. Mounted once in the root layout. */
export function AdsSheet() {
  const { c } = useTheme();
  const { ads } = useSettings();
  const open = useSyncExternalStore((f) => (listeners.add(f), () => void listeners.delete(f)), () => visible);
  const close = () => set(false);
  // Shown once on its own, after the welcome sheet has been dealt with.
  useEffect(() => {
    if (Storage.getItemSync("ads-sheet")) return;
    const id = setInterval(() => {
      if (!Storage.getItemSync("welcome-sheet")) return;
      Storage.setItemSync("ads-sheet", "seen");
      set(true);
      clearInterval(id);
    }, 1500);
    return () => clearInterval(id);
  }, []);
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <Pressable style={styles.scrim} onPress={close} accessibilityLabel="Close">
        <Pressable style={[styles.card, { backgroundColor: c.bg }]} onPress={() => {}}>
          <Text style={[styles.title, { color: c.text }]}>Ads</Text>
          <Text style={[styles.body, { color: c.text2 }]}>
            GetFoss is free, and running its servers costs real money every month. The ads you see pay for that. They never sit next to a download button, and you can turn them off any time here or in Settings. Keeping them on helps keep GetFoss alive.
          </Text>
          <View style={[styles.row, { backgroundColor: c.surface }]}>
            <Text style={[styles.label, { color: c.text }]}>Show ads</Text>
            <Switch value={ads === "on"} onValueChange={(v) => setSetting("ads", v ? "on" : "off")} trackColor={{ true: c.accent }} />
          </View>
          <Pressable accessibilityRole="button" onPress={close} style={({ pressed }) => [styles.btn, { backgroundColor: c.accent, opacity: pressed ? 0.85 : 1 }]}>
            <Text style={styles.btnText}>Done</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", alignItems: "center", justifyContent: "center", padding: 24 },
  card: { width: "100%", maxWidth: 420, borderRadius: 28, padding: 22, gap: 14 },
  title: { fontSize: 22, fontWeight: "800", textAlign: "center" },
  body: { fontSize: 15, lineHeight: 22, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderRadius: radius.button + 6, paddingHorizontal: 16, minHeight: 54 },
  label: { fontSize: 17, fontWeight: "600" },
  btn: { minHeight: 54, borderRadius: radius.button + 6, alignItems: "center", justifyContent: "center" },
  btnText: { color: "#fff", fontSize: 17, fontWeight: "700" },
});
