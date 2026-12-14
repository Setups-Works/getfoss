import { Text } from "@/components/Text";
import type { AppSummary } from "@getfoss/shared/api";
import { compact } from "@getfoss/shared/format";
import { radius } from "@getfoss/shared/theme";
import { Link } from "expo-router";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { useTheme } from "@/lib/theme";
import { AppIcon } from "./AppIcon";
import { Stat } from "./Icon";
import { LicenseShield } from "./LicenseShield";

// Material 3 Expressive uses rounder containers than the site's 16px cards.
const CORNER = Platform.OS === "android" ? 28 : radius.card + 4;

export function AppTile({ app, width }: { app: AppSummary; width: number }) {
  const { c } = useTheme();
  return (
    <Link href={{ pathname: "/app/[owner]/[repo]", params: { owner: app.owner, repo: app.name } }} asChild>
      <Pressable
        accessibilityLabel={`${app.name} details`}
        android_ripple={{ color: c.surface3 }}
        style={StyleSheet.flatten([styles.tile, { width, backgroundColor: c.surface }])}
      >
        <AppIcon app={app} size={72} />
        <View style={styles.nameRow}>
          <Text translate={false} numberOfLines={1} style={[styles.name, { color: c.text }]}>{app.name}</Text>
          <LicenseShield license={app.license} />
        </View>
        {app.version ? <Text numberOfLines={1} style={[styles.line, { color: c.text }]}>{app.version}</Text> : null}
        <View style={styles.statRow}>
          <Stat icon="star" label="Stars" value={compact(app.stars)} color={c.text2} style={styles.small} />
          <Text translate={false} numberOfLines={1} style={[styles.small, styles.language, { color: c.text2 }]}>{app.language ?? app.license}</Text>
        </View>
        {app.sponsored && <Text style={[styles.line, { color: c.accent, fontWeight: "600" }]}>Sponsored</Text>}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  tile: { alignItems: "center", padding: 14, borderRadius: CORNER, borderCurve: "continuous", overflow: "hidden" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 12, maxWidth: "100%" },
  name: { flexShrink: 1, fontSize: 16, fontWeight: Platform.OS === "android" ? "700" : "600" },
  line: { fontSize: 13, marginTop: 3 },
  statRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 3, maxWidth: "100%" },
  small: { fontSize: 13 },
  language: { flexShrink: 1 },
});
