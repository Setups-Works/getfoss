import { Text } from "@/components/Text";
import * as Clipboard from "expo-clipboard";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/theme";

const MONO = Platform.OS === "ios" ? "Menlo" : "monospace";

/** A command line as the website draws it: manager, command (scrolls sideways) and a Copy button. */
export function CopyItem({ cmd, label }: { cmd: string; label: string }) {
  const { c } = useTheme();
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setDone(false), 1600);
    return () => clearTimeout(t);
  }, [done]);
  return (
    <View style={[styles.cmd, { backgroundColor: c.surface2 }]}>
      <Text translate={false} style={[styles.manager, { color: c.accent }]}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ alignItems: "center" }}>
        <Text translate={false} style={{ color: c.text, fontFamily: MONO, fontSize: 13 }}>{cmd}</Text>
      </ScrollView>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={done ? "Copied" : `Copy ${label} command`}
        hitSlop={8}
        onPress={() => void Clipboard.setStringAsync(cmd).then(() => setDone(true))}
        style={[styles.copy, { backgroundColor: c.accent }]}
      >
        <SymbolView name={done ? { ios: "checkmark.shield", android: "verified_user" } : { ios: "doc.on.doc", android: "content_copy" }} size={16} tintColor="#fff" />
        <Text style={styles.copyText}>{done ? "Copied" : "Copy"}</Text>
      </Pressable>
    </View>
  );
}

/** The website's download row: icon, name and note, and a green round arrow. */
export function DownloadRow({ title, sub, onPress }: { title: string; sub: string; onPress: () => void }) {
  const { c } = useTheme();
  const arrow = { ios: "arrow.down.to.line", android: "download" } as const;
  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: c.surface3 }}
      onPress={onPress}
      style={({ pressed }) => [styles.row, { backgroundColor: pressed ? c.surface3 : c.surface2 }]}
    >
      <SymbolView name={arrow} size={22} tintColor={c.text} />
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontSize: 15, fontWeight: "600", lineHeight: 20 }}>{title}</Text>
        <Text numberOfLines={1} style={{ color: c.text2, fontSize: 13, lineHeight: 20 }}>{sub}</Text>
      </View>
      <View style={[styles.go, { backgroundColor: c.success }]}>
        <SymbolView name={arrow} size={18} tintColor="#fff" />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cmd: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 10, paddingVertical: 8, paddingLeft: 12, paddingRight: 8, marginTop: 8 },
  manager: { minWidth: 40, fontSize: 11, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.4 },
  copy: { flexDirection: "row", alignItems: "center", gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 8 },
  copyText: { color: "#fff", fontSize: 13, fontWeight: "600" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 12, marginTop: 8, overflow: "hidden" },
  go: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
});
