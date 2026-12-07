import type { AppSummary } from "@getfoss/shared/api";
import { FlatList, type FlatListProps, Platform, useWindowDimensions } from "react-native";
import { useNavScroll } from "@/lib/navbar";
import { AppTile } from "./AppTile";

export const PAD = 16;
const GAP = 12;

type Props = Omit<FlatListProps<AppSummary>, "data" | "renderItem"> & { apps: AppSummary[] };

export function AppGrid({ apps, ...rest }: Props) {
  const onScroll = useNavScroll();
  const { width } = useWindowDimensions();
  const columns = Math.max(2, Math.floor((width - PAD) / 180));
  const tile = Math.floor((width - PAD * 2 - GAP * (columns - 1)) / columns);
  return (
    <FlatList
      key={columns}
      data={apps}
      numColumns={columns}
      keyExtractor={(a) => `${a.owner}/${a.name}`}
      renderItem={({ item }) => <AppTile app={item} width={tile} />}
      columnWrapperStyle={{ gap: GAP }}
      contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: Platform.OS === "android" ? 128 : 32, gap: GAP }}
      onScroll={onScroll}
      scrollEventThrottle={32}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      {...rest}
    />
  );
}
