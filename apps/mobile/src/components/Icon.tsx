import { Text } from "@/components/Text";
import { Image } from "expo-image";
import { type StyleProp, type TextStyle, View } from "react-native";

// The website's icons (apps/web/components/Icon.tsx), as SVG files.
const ICONS = {
  star: require("../../assets/icons/star.svg"),
  fork: require("../../assets/icons/fork.svg"),
  clock: require("../../assets/icons/clock.svg"),
  repo: require("../../assets/icons/repo.svg"),
  people: require("../../assets/icons/people.svg"),
  download: require("../../assets/icons/download.svg"),
  tag: require("../../assets/icons/tag.svg"),
  law: require("../../assets/icons/law.svg"),
  shield: require("../../assets/icons/shield.svg"),
  person: require("../../assets/icons/person.svg"),
  org: require("../../assets/icons/org.svg"),
  grid: require("../../assets/icons/grid.svg"),
  web: require("../../assets/icons/web.svg"),
  android: require("../../assets/icons/android.svg"),
  ios: require("../../assets/icons/ios.svg"),
  macos: require("../../assets/icons/macos.svg"),
  linux: require("../../assets/icons/linux.svg"),
  windows: require("../../assets/icons/windows.svg"),
  code: require("../../assets/icons/code.svg"),
  box: require("../../assets/icons/box.svg"),
};

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 14, color }: { name: IconName; size?: number; color: string }) {
  return <Image source={ICONS[name]} tintColor={color} style={{ width: size, height: size }} />;
}

/** An icon with its value, such as a star count. `label` says what the icon means to screen readers. */
export function Stat({ icon, label, value, color, style }: { icon: IconName; label?: string; value: string; color: string; style?: StyleProp<TextStyle> }) {
  return (
    <View accessible accessibilityLabel={label ? `${label}: ${value}` : value} style={{ flexDirection: "row", alignItems: "center", gap: 5, flexShrink: 1 }}>
      <Icon name={icon} color={color} />
      <Text numberOfLines={1} style={[{ color, fontSize: 14, flexShrink: 1 }, style]}>{value}</Text>
    </View>
  );
}
