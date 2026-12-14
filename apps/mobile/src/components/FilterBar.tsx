import { Text } from "@/components/Text";
import { GlassView, isGlassEffectAPIAvailable } from "expo-glass-effect";
import { Pressable, ScrollView, StyleSheet } from "react-native";
import { useTheme } from "@/lib/theme";
import type { FilterBarProps } from "./FilterBar.types";

const glass = isGlassEffectAPIAvailable();

/** iOS: a row of Liquid Glass pills. */
export function FilterBar<T extends string>({ options, value, onChange }: FilterBarProps<T>) {
  const { c } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
      {options.map((o) => {
        const on = o.value === value;
        const label = <Text style={[styles.label, { color: on ? "#fff" : c.text }]}>{o.label}</Text>;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)}>
            {glass ? (
              // the key remounts the view: a changed tint is not always repainted on a live glass view
              <GlassView key={on ? "on" : "off"} isInteractive tintColor={on ? c.accent : undefined} style={styles.pill}>{label}</GlassView>
            ) : (
              <Text style={[styles.pill, styles.label, { overflow: "hidden", lineHeight: 38, color: on ? "#fff" : c.text, backgroundColor: on ? c.accent : c.surface2 }]}>{o.label}</Text>
            )}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 8, paddingHorizontal: 16, paddingVertical: 10 },
  pill: { height: 38, borderRadius: 19, paddingHorizontal: 16, justifyContent: "center" },
  label: { fontSize: 15, fontWeight: "600" },
});
