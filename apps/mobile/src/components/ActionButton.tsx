import { Text } from "@/components/Text";
import { GlassView, isGlassEffectAPIAvailable } from "expo-glass-effect";
import { Pressable, StyleSheet } from "react-native";
import { useTheme } from "@/lib/theme";
import type { ActionButtonProps } from "./ActionButton.types";

const glass = isGlassEffectAPIAvailable();

/** iOS: Liquid Glass capsule (a solid capsule before iOS 26). */
export function ActionButton({ label, onPress, primary }: ActionButtonProps) {
  const { c } = useTheme();
  const text = <Text style={[styles.label, { color: primary ? "#fff" : c.text }]}>{label}</Text>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress}>
      {glass ? (
        <GlassView isInteractive tintColor={primary ? c.accent : undefined} style={styles.capsule}>{text}</GlassView>
      ) : (
        <Text style={[styles.capsule, styles.label, { overflow: "hidden", lineHeight: 52, color: primary ? "#fff" : c.text, backgroundColor: primary ? c.accent : c.surface2 }]}>{label}</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  capsule: { height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center", paddingHorizontal: 20, textAlign: "center" },
  label: { fontSize: 17, fontWeight: "600" },
});
