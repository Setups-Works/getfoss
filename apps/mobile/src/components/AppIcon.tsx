import { Text } from "@/components/Text";
import type { AppSummary } from "@getfoss/shared/api";
import { PLATFORM_BG } from "@getfoss/shared/icon";
import { Image } from "expo-image";
import { useState } from "react";
import { View } from "react-native";

export function AppIcon({ app, size }: { app: Pick<AppSummary, "icon" | "name" | "platform">; size: number }) {
  const [broken, setBroken] = useState(false);
  const shape = { width: size, height: size, borderRadius: size * 0.235, borderCurve: "continuous" as const };
  if (app.icon && !broken)
    return <Image source={app.icon} style={[shape, { backgroundColor: "#fff" }]} contentFit="contain" onError={() => setBroken(true)} />;
  return (
    <View style={[shape, { alignItems: "center", justifyContent: "center", backgroundColor: "#6B7787", experimental_backgroundImage: PLATFORM_BG[app.platform ?? ""] }]}>
      <Text translate={false} style={{ color: "#fff", fontSize: size * 0.42, fontWeight: "700" }}>{app.name.charAt(0).toUpperCase()}</Text>
    </View>
  );
}
