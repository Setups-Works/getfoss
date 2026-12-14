import { Text } from "@/components/Text";
import { type AndroidSymbol, type SFSymbol, SymbolView } from "expo-symbols";
import type { ReactNode } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/theme";
import { Icon, type IconName } from "./Icon";

const android = Platform.OS === "android";

/** A row's leading symbol, on a coloured tile (squircle on iOS, circle on Android). */
export type RowIcon = { ios: SFSymbol; android: AndroidSymbol; color: string };

/** A titled group of rows. Android gets Material 3 Expressive's separate, rounded segments. */
export function Section({ title, note, children }: { title?: string; note?: string; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {title && <Text style={[styles.title, { color: android ? c.accent : c.text2 }]}>{title}</Text>}
      <View style={[styles.group, !android && { backgroundColor: c.surface }]}>{children}</View>
      {note && <Text style={[styles.note, { color: c.text2 }]}>{note}</Text>}
    </View>
  );
}

function Tile({ icon }: { icon: RowIcon }) {
  return (
    <View style={[styles.tile, { backgroundColor: icon.color }]}>
      <SymbolView name={{ ios: icon.ios, android: icon.android }} size={android ? 20 : 17} tintColor="#fff" />
    </View>
  );
}

export function Row({ label, value, icon, glyph, onPress, raw }: { raw?: boolean; label: string; value?: string; icon?: RowIcon; glyph?: IconName; onPress?: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      onPress={onPress}
      android_ripple={{ color: c.surface3 }}
      style={({ pressed }) => [styles.row, android ? [styles.segment, { backgroundColor: c.surface }] : pressed && { backgroundColor: c.surface2 }]}
    >
      {icon && <Tile icon={icon} />}
      {glyph && <Icon name={glyph} size={18} color={c.text2} />}
      <Text style={[styles.label, { color: c.text }]}>{label}</Text>
      <Text translate={!raw} numberOfLines={2} style={[styles.value, { color: c.text2 }]}>{value}</Text>
      {onPress ? <Text style={{ color: c.text2, fontSize: 18 }}>›</Text> : null}
    </Pressable>
  );
}

/** A row whose control (a choice, swatches) sits under its label. */
export function Control({ label, icon, children }: { label: string; icon: RowIcon; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={[{ paddingVertical: 10 }, android && [styles.segment, { backgroundColor: c.surface }]]}>
      <View style={[styles.row, { minHeight: 36 }]}>
        <Tile icon={icon} />
        <Text style={[styles.label, { color: c.text }]}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: android ? 14 : 13, fontWeight: "700", paddingHorizontal: 16 },
  group: { borderRadius: android ? 24 : 22, borderCurve: "continuous", overflow: "hidden", gap: android ? 2 : 0 },
  segment: { borderRadius: 4, minHeight: 56 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingHorizontal: 14 },
  tile: { width: android ? 34 : 30, height: android ? 34 : 30, borderRadius: android ? 17 : 8, borderCurve: "continuous", alignItems: "center", justifyContent: "center" },
  label: { fontSize: 16, flexShrink: 1 },
  value: { flex: 1, fontSize: 15, textAlign: "right" },
  note: { fontSize: 13, lineHeight: 18, paddingHorizontal: 16 },
});
