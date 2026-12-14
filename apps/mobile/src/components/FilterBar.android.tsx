import { useT } from "@/lib/translate";
import { Host, Text, ToggleButton } from "@expo/ui/jetpack-compose";
import { ScrollView } from "react-native";
import { useTheme } from "@/lib/theme";
import type { FilterBarProps } from "./FilterBar.types";

/** Android: Material 3 Expressive toggle buttons, which change shape when selected. */
export function FilterBar<T extends string>({ options, value, onChange }: FilterBarProps<T>) {
  const t = useT();
  const { c, dark } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 8 }}>
      {options.map((o) => (
        <Host key={o.value} matchContents seedColor={c.accent} colorScheme={dark ? "dark" : "light"}>
          <ToggleButton checked={o.value === value} onCheckedChange={() => onChange(o.value)}>
            <Text>{t(o.label)}</Text>
          </ToggleButton>
        </Host>
      ))}
    </ScrollView>
  );
}
