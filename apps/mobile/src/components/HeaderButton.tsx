import { type AndroidSymbol, type SFSymbol, SymbolView } from "expo-symbols";
import { Pressable } from "react-native";
import { useTheme } from "@/lib/theme";

export interface HeaderButtonProps { label: string; ios: SFSymbol; android: AndroidSymbol; onPress: () => void }

/** An icon button for the navigation header (Liquid Glass gives it its bubble on iOS). */
export function HeaderButton({ label, ios, android, onPress }: HeaderButtonProps) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} hitSlop={6} onPress={onPress} style={{ width: 38, height: 36, alignItems: "center", justifyContent: "center" }}>
      <SymbolView name={{ ios, android }} size={22} tintColor={c.text} />
    </Pressable>
  );
}
