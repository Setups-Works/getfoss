import { useT } from "@/lib/translate";
import { Button, FilledTonalButton, Host, Text } from "@expo/ui/jetpack-compose";
import { fillMaxWidth, height } from "@expo/ui/jetpack-compose/modifiers";
import { useTheme } from "@/lib/theme";
import type { ActionButtonProps } from "./ActionButton.types";

/** Android: Material 3 Expressive medium button (56dp). */
export function ActionButton({ label, onPress, primary }: ActionButtonProps) {
  const t = useT();
  const { c, dark } = useTheme();
  const Kind = primary ? Button : FilledTonalButton;
  return (
    <Host matchContents={{ vertical: true }} seedColor={c.accent} colorScheme={dark ? "dark" : "light"}>
      <Kind onClick={onPress} modifiers={[fillMaxWidth(), height(56)]}>
        <Text style={{ typography: "titleMedium" }}>{t(label)}</Text>
      </Kind>
    </Host>
  );
}
