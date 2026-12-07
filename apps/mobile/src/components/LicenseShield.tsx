import { SymbolView } from "expo-symbols";
import { View } from "react-native";
import { useTheme } from "@/lib/theme";

/** Green shield beside the name of an app that has an open-source license, as on the website. */
export function LicenseShield({ license, size = 16 }: { license?: string | null; size?: number }) {
  const { c } = useTheme();
  if (!license) return null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Open source · license ${license}`}>
      <SymbolView name={{ ios: "checkmark.shield", android: "verified_user" }} size={size} tintColor={c.success} />
    </View>
  );
}
