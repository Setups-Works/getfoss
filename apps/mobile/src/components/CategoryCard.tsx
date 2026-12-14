import { Text } from "@/components/Text";
import { CATEGORIES, type CategoryId } from "@getfoss/shared/categories";
import { Platform, Pressable, StyleSheet } from "react-native";

export interface CategoryCardProps { id: CategoryId; count: number; onPress: () => void }

/** A category in the website's colours, with Material 3 Expressive's rounder corners and ripple on Android. */
export function CategoryCard({ id, count, onPress }: CategoryCardProps) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} android_ripple={{ color: "rgba(255,255,255,0.25)", foreground: true }} style={[styles.card, { experimental_backgroundImage: CATEGORIES[id].bg }]}>
      <Text style={styles.name}>{CATEGORIES[id].label}</Text>
      <Text style={styles.count}>{count} apps</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 92, borderRadius: Platform.OS === "android" ? 28 : 22, overflow: "hidden", borderCurve: "continuous", padding: 20, justifyContent: "center", backgroundColor: "#4B576B" },
  name: { color: "#fff", fontSize: 20, fontWeight: "700" },
  count: { color: "rgba(255,255,255,0.85)", fontSize: 14, marginTop: 4 },
});
