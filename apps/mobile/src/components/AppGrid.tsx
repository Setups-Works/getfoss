import type { AppSummary } from "@getfoss/shared/api";
import { useEffect, useState } from "react";
import { FlatList, type FlatListProps, Platform, useWindowDimensions, View } from "react-native";
import { AdSlot } from "@/lib/ads";
import { useNavScroll } from "@/lib/navbar";
import { AppTile } from "./AppTile";
import { NativeAdCard } from "./NativeAdCard";

export const PAD = 16;
const GAP = 12;

// ads in a long list: after the 4th row, then every 10 rows, three at most
const FIRST_AD = 4;
const AD_EVERY = 10;
const MAX_ADS = 3;

type GridRow = { key: string; apps: AppSummary[]; ad?: undefined } | { key: string; ad: number };
type Props = Omit<FlatListProps<GridRow>, "data" | "renderItem"> & { apps: AppSummary[]; ads?: boolean };

function toRows(apps: AppSummary[], columns: number, ads: boolean) {
  const rows: GridRow[] = [];
  for (let i = 0; i < apps.length; i += columns) {
    const before = i / columns - FIRST_AD; // app rows since the first ad's place
    if (ads && before >= 0 && before % AD_EVERY === 0 && before / AD_EVERY < MAX_ADS) rows.push({ key: `ad-${before}`, ad: before / AD_EVERY });
    const part = apps.slice(i, i + columns);
    rows.push({ key: `${part[0].owner}/${part[0].name}`, apps: part });
  }
  return rows;
}

export function AppGrid({ apps, ads = false, ...rest }: Props) {
  const onScroll = useNavScroll();
  const { width } = useWindowDimensions();
  const [slots] = useState(() => Array.from({ length: MAX_ADS }, () => new AdSlot()));
  useEffect(() => {
    slots.forEach((s) => s.open());
    return () => slots.forEach((s) => s.close());
  }, [slots]);
  const columns = Math.max(2, Math.floor((width - PAD) / 180));
  const tile = Math.floor((width - PAD * 2 - GAP * (columns - 1)) / columns);
  return (
    <FlatList
      key={columns}
      data={toRows(apps, columns, ads)}
      keyExtractor={(row) => row.key}
      renderItem={({ item }) =>
        item.ad === undefined ? (
          <View style={{ flexDirection: "row", gap: GAP }}>
            {item.apps.map((a) => <AppTile key={`${a.owner}/${a.name}`} app={a} width={tile} />)}
          </View>
        ) : <NativeAdCard slot={slots[item.ad]} />
      }
      contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: Platform.OS === "android" ? 128 : 32, gap: GAP }}
      onScroll={onScroll}
      scrollEventThrottle={32}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      {...rest}
    />
  );
}
