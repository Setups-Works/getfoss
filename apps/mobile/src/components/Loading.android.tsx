import { Host, LoadingIndicator } from "@expo/ui/jetpack-compose";
import { View } from "react-native";
import { useTheme } from "@/lib/theme";

/** Material 3 Expressive shape-morphing indicator. */
export function Loading() {
  const { c, dark } = useTheme();
  return (
    <View style={{ padding: 40, alignItems: "center" }}>
      <Host matchContents seedColor={c.accent} colorScheme={dark ? "dark" : "light"}><LoadingIndicator /></Host>
    </View>
  );
}
