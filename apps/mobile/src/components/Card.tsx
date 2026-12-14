import { Text } from "@/components/Text";
import { radius } from "@getfoss/shared/theme";
import type { ReactNode } from "react";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/theme";
import { Icon, type IconName } from "./Icon";

const CORNER = Platform.OS === "android" ? 28 : radius.card + 8;

/** `small` is the website's smaller card heading. */
export function Card({ title, small, children }: { title?: string; small?: boolean; children: ReactNode }) {
  const { c } = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: c.surface }]}>
      {title && <Text style={[styles.title, small && styles.small, { color: c.text }]}>{title}</Text>}
      {children}
    </View>
  );
}

/** A tappable file inside a card. */
export function Item({ title, sub, right, icon, rightIcon, onPress }: { title: string; sub?: string; right?: string; icon?: IconName; rightIcon?: IconName; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} android_ripple={{ color: c.surface3 }} style={({ pressed }) => [styles.item, { backgroundColor: pressed ? c.surface3 : c.surface2 }]}>
      {icon && <Icon name={icon} size={22} color={c.text} />}
      <View style={{ flex: 1 }}>
        <Text style={{ color: c.text, fontSize: 15, fontWeight: "600" }}>{title}</Text>
        {sub && <Text numberOfLines={1} style={{ color: c.text2, fontSize: 13 }}>{sub}</Text>}
      </View>
      {rightIcon && <Icon name={rightIcon} color={c.text2} />}
      {right && <Text style={{ color: c.text2, fontSize: 13 }}>{right}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: CORNER, borderCurve: "continuous", padding: 18 },
  title: { fontSize: 20, fontWeight: Platform.OS === "android" ? "800" : "700", marginBottom: 8 },
  small: { fontSize: 16, fontWeight: "600", marginBottom: 4 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: radius.button, marginTop: 8, minHeight: 52, overflow: "hidden" },
});
