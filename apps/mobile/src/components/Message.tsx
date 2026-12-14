import { Text } from "@/components/Text";
import { View } from "react-native";
import { useTheme } from "@/lib/theme";
import { ActionButton } from "./ActionButton";

export function Message({ text, onRetry }: { text: string; onRetry?: () => void }) {
  const { c } = useTheme();
  return (
    <View style={{ padding: 32, gap: 16 }}>
      <Text style={{ color: c.text2, fontSize: 15, lineHeight: 22, textAlign: "center" }}>{text}</Text>
      {onRetry && <ActionButton label="Try again" onPress={onRetry} />}
    </View>
  );
}
