import { radius } from "@getfoss/shared/theme";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { Text } from "@/components/Text";
import { adPreview, ads, closeNotice, noticeSeen } from "@/lib/ads";
import { useTheme } from "@/lib/theme";
import { Icon } from "./Icon";

/** Tells people once why there are ads. AdMob forbids asking anyone to tap them, so it only explains. */
export function AdNotice() {
  const { c } = useTheme();
  const [open, setOpen] = useState(() => (!!ads || adPreview) && !noticeSeen());
  if (!open) return null;
  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      <View style={styles.head}>
        <Icon name="shield" size={22} color={c.accent} />
        <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>Why you see ads</Text>
      </View>
      <Text style={[styles.body, { color: c.text2 }]}>GetFoss is free to use. A few small ads help pay for the server that runs it. They never cover the screen or interrupt you.</Text>
      <Pressable
        accessibilityRole="button"
        android_ripple={{ color: c.surface3 }}
        onPress={() => { closeNotice(); setOpen(false); }}
        style={[styles.button, { backgroundColor: c.surface2 }]}
      >
        <Text style={{ color: c.text, fontSize: 15, fontWeight: "600" }}>Got it</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 16, padding: 18, gap: 10, borderRadius: Platform.OS === "android" ? 28 : radius.card + 8, borderCurve: "continuous" },
  head: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { flexShrink: 1, fontSize: 17, fontWeight: "700" },
  body: { fontSize: 15, lineHeight: 22 },
  button: { alignSelf: "flex-start", minHeight: 44, paddingHorizontal: 20, borderRadius: 22, overflow: "hidden", alignItems: "center", justifyContent: "center" },
});
