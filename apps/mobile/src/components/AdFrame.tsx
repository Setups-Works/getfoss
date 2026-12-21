import { Text } from "@/components/Text";
import { openAdsSheet } from "@/components/AdsSheet";
import { useSettings } from "@/lib/settings";
import { useTheme } from "@/lib/theme";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

/** Wraps an ad with an "Ad" label and a link to the on/off popup. Nothing when the user turned ads off. */
export function AdFrame({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const { ads } = useSettings();
  if (ads === "off") return null;
  return (
    <View>
      {children}
      <Pressable accessibilityRole="button" onPress={openAdsSheet} hitSlop={8}>
        <Text style={[styles.cap, { color: c.text2 }]}>Ad · Turn ads off</Text>
      </Pressable>
    </View>
  );
}
const styles = StyleSheet.create({ cap: { fontSize: 12, textAlign: "center" } });
