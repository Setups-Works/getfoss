import type { AppSummary, ListResponse } from "@getfoss/shared/api";
import { CATEGORIES, isCategory } from "@getfoss/shared/categories";
import { isPlatform, PLATFORM_ORDER, PLATFORMS, type PlatformId } from "@getfoss/shared/platforms";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { ActionButton } from "@/components/ActionButton";
import { AppGrid } from "@/components/AppGrid";
import { FilterBar } from "@/components/FilterBar";
import { Loading } from "@/components/Loading";
import { Message } from "@/components/Message";
import { get, usePaged } from "@/lib/api";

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

  // like the website's "Load more": once the catalog ends, keep finding new apps on GitHub
  const live = category ? `category=${category}${platform ? `&platform=${platform}` : ""}` : platform && !params.q ? `platform=${platform}` : undefined;
  const [extra, setExtra] = useState<{ key?: string; apps: AppSummary[]; page: number; busy?: boolean; note?: string }>({ apps: [], page: 0 });
  const found = extra.key === live ? extra : { apps: [] as AppSummary[], page: 0, busy: false, note: undefined };
  const findMore = async () => {
    const page = found.page + 1;
    setExtra({ key: live, apps: found.apps, page: found.page, busy: true });
    try {
      const r = await get<{ apps: AppSummary[]; end: boolean; error?: boolean }>(`/api/more?${live}&page=${page}`);
      const fresh = r.apps.map((a) => ({ ...a, platform }));
      const note = r.error ? "GitHub is busy. Try again shortly." : r.end ? "That's everything for now." : undefined;
      setExtra({ key: live, apps: [...found.apps, ...fresh], page: r.error ? found.page : page, note });
    } catch (e) {
      setExtra({ key: live, apps: found.apps, page: found.page, note: (e as Error).message });
    }
  };

  const apps = [...list.apps];
  const have = new Set(apps.map((a) => `${a.owner}/${a.name}`.toLowerCase()));
  for (const a of found.apps) if (!have.has(`${a.owner}/${a.name}`.toLowerCase())) apps.push(a);
  const ended = !list.loading && !list.error && list.total !== undefined && list.apps.length >= list.total;

  return (
    <>
      <Stack.Screen options={{ title }} />
      <AppGrid
        apps={apps}
        onEndReached={list.more}
        onEndReachedThreshold={0.6}
        ListHeaderComponent={category ? <FilterBar options={FILTERS} value={filter} onChange={setFilter} /> : undefined}
        ListHeaderComponentStyle={{ marginHorizontal: -16 }}
        ListEmptyComponent={
          list.error ? <Message text={list.error} onRetry={list.retry} /> : list.loading ? <Loading /> : <Message text="No apps here yet." />
        }
        ListFooterComponent={
          live && ended ? (
            <View style={{ gap: 8, paddingTop: 12 }}>
              {found.note ? <Message text={found.note} /> : null}
              {found.busy ? <Loading /> : <ActionButton label="Find more on GitHub" onPress={findMore} />}
            </View>
          ) : undefined
        }
      />
    </>
  );
}
