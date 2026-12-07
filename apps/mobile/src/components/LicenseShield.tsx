import { View } from "react-native";
import { useTheme } from "@/lib/theme";
import { Icon } from "./Icon";

/** Green shield beside the name of an app that has an open-source license, as on the website. */
export function LicenseShield({ license, size = 16 }: { license?: string | null; size?: number }) {
  const { c } = useTheme();
  if (!license) return null;
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={`Open source · license ${license}`}>
      <Icon name="shield" size={size} color={c.success} />
    </View>
  );
}
