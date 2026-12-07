import type { AppSummary } from "@getfoss/shared/api";
import { useWindowDimensions, View } from "react-native";
import { AppTile } from "./AppTile";

/** Tiles in rows, for short lists inside a ScrollView (long lists use AppGrid). */
export function WrapGrid({ apps }: { apps: AppSummary[] }) {
  const { width } = useWindowDimensions();
  const columns = Math.max(2, Math.floor((width - 16) / 180));
  const tile = Math.floor((width - 32 - 12 * (columns - 1)) / columns);
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
      {apps.map((a) => <AppTile key={`${a.owner}/${a.name}`} app={a} width={tile} />)}
    </View>
  );
}
