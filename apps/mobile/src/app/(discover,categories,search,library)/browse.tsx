import { adsAllowedFor } from "@getfoss/shared/ads";
import type { ListResponse } from "@getfoss/shared/api";
import { CATEGORIES, isCategory } from "@getfoss/shared/categories";
import { isPlatform, PLATFORM_ORDER, PLATFORMS, type PlatformId } from "@getfoss/shared/platforms";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { AppGrid } from "@/components/AppGrid";
import { FilterBar } from "@/components/FilterBar";
import { Loading } from "@/components/Loading";
import { Message } from "@/components/Message";
import { usePaged } from "@/lib/api";

const FILTERS = [{ value: "all" as const, label: "All" }, ...PLATFORM_ORDER.map((id) => ({ value: id, label: PLATFORMS[id].label }))];

/** All apps in a category (with a platform filter), for a platform, or matching a topic. */
export default function Browse() {
  const params = useLocalSearchParams<{ category?: string; platform?: string; q?: string }>();
  const category = params.category && isCategory(params.category) ? params.category : undefined;
  const fixed = params.platform && isPlatform(params.platform) ? params.platform : undefined;
  const [filter, setFilter] = useState<PlatformId | "all">("all");
  const platform = fixed ?? (filter === "all" ? undefined : filter);
  const query = [category && `category=${category}`, platform && `platform=${platform}`, params.q && `q=${encodeURIComponent(params.q)}`].filter(Boolean).join("&");
  const list = usePaged<ListResponse>(`/api/v1/apps?${query}`);
  const title = category ? CATEGORIES[category].label : fixed ? `${PLATFORMS[fixed].label} apps` : params.q ? `#${params.q}` : "Apps";

  const apps = list.apps;

  return (
    <>
      <Stack.Screen options={{ title }} />
      <AppGrid
        apps={apps}
        ads={adsAllowedFor(params.q ?? "")}
        onEndReached={list.more}
        onEndReachedThreshold={0.6}
        ListHeaderComponent={category ? <FilterBar options={FILTERS} value={filter} onChange={setFilter} /> : undefined}
        ListHeaderComponentStyle={{ marginHorizontal: -16 }}
        ListEmptyComponent={
          list.error ? <Message text={list.error} onRetry={list.retry} /> : list.loading ? <Loading /> : <Message text="No apps here yet." />
        }
      />
    </>
  );
}
