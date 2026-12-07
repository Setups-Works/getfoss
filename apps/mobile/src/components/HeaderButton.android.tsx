import { Image } from "expo-image";
import { SymbolView } from "expo-symbols";
import { Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/theme";
import type { HeaderButtonProps } from "./HeaderButton";

/** Android: a round button with a filled background, clear against the white or dark header. */
export function HeaderButton({ label, android, onPress }: HeaderButtonProps) {
  const { c } = useTheme();
  return (
    // the fill sits on its own View, apart from the Pressable that carries the ripple
    <View collapsable={false} style={[styles.circle, { backgroundColor: c.surface2 }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        hitSlop={6}
        onPress={onPress}
        android_ripple={{ color: c.surface3, foreground: true }}
        style={styles.press}
      >
        {android === "settings" ? (
          <Image source={require("../../assets/nav/settings.svg")} style={{ width: 24, height: 24 }} tintColor={c.text} />
        ) : (
          <SymbolView name={{ android }} size={22} tintColor={c.text} />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { width: 44, height: 44, borderRadius: 22, overflow: "hidden" },
  press: { flex: 1, alignItems: "center", justifyContent: "center" },
});
