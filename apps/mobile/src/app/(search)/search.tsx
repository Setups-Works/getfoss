import { useT } from "@/lib/translate";
import { Text } from "@/components/Text";
import type { ListResponse, SearchResponse } from "@getfoss/shared/api";
import { PLATFORM_ORDER, PLATFORMS, type PlatformId } from "@getfoss/shared/platforms";
import { Image } from "expo-image";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, Pressable, ScrollView, View } from "react-native";
import { Scroll } from "@/components/Scroll";
import { FilterBar } from "@/components/FilterBar";
import { Loading } from "@/components/Loading";
import { Message } from "@/components/Message";
import { WrapGrid } from "@/components/WrapGrid";
import { useApi, usePaged } from "@/lib/api";
import { setQuery, useQuery } from "@/lib/search";
import { useTheme } from "@/lib/theme";

type Kind = "all" | "apps" | "repos" | "devs";
const KINDS: { value: Kind; label: string }[] = [
  { value: "all", label: "All" },
  { value: "apps", label: "Apps" },
  { value: "repos", label: "Repositories" },
  { value: "devs", label: "Developers" },
];
const PLATFORM_FILTERS = [{ value: "any" as const, label: "Any platform" }, ...PLATFORM_ORDER.map((id) => ({ value: id, label: PLATFORMS[id].label }))];

export default function Search() {
  const t = useT();
  const { c } = useTheme();
  const text = useQuery();
  const [q, setQ] = useState("");
  const [kind, setKind] = useState<Kind>("all");
  const [platform, setPlatform] = useState<PlatformId | "any">("any");
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 400);
    return () => clearTimeout(t);
  }, [text]);
  const ready = q.length > 1;
  const wantApps = kind === "all" || kind === "apps";
  const apps = usePaged<ListResponse>(ready && wantApps ? `/api/v1/apps?q=${encodeURIComponent(q)}${platform === "any" ? "" : `&platform=${platform}`}` : null);
  // repositories and developers come live from GitHub
  const live = useApi<SearchResponse>(ready && kind !== "apps" ? `/api/v1/search?q=${encodeURIComponent(q)}` : null);
  const heading = { color: c.text, fontSize: 20, fontWeight: "700" as const, paddingHorizontal: 16 };

  return (
    <>
      {/* Android's field is in the floating bar, so only iOS asks the header for one */}
      {Platform.OS === "ios" && (
        <Stack.Screen
          options={{
            headerSearchBarOptions: {
              placeholder: t("Search apps, repos, developers"),
              autoCapitalize: "none",
              onChangeText: (e) => setQuery(e.nativeEvent.text),
              onCancelButtonPress: () => setQuery(""),
            },
          }}
        />
      )}
      <Scroll
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: 40, gap: 12 }}
        onScroll={(e) => {
          const { contentOffset, contentSize, layoutMeasurement } = e.nativeEvent;
          if (kind === "apps" && contentOffset.y + layoutMeasurement.height > contentSize.height - 600) apps.more();
        }}
        scrollEventThrottle={200}
      >
        {!ready && <Message text="Type at least two letters to search apps, repositories and developers." />}
        {ready && <FilterBar options={KINDS} value={kind} onChange={setKind} />}
        {ready && wantApps && (
          <>
            <FilterBar options={PLATFORM_FILTERS} value={platform} onChange={setPlatform} />
            {kind === "all" && <Text style={heading}>Apps</Text>}
            <View style={{ paddingHorizontal: 16 }}>
              {apps.error ? <Message text={apps.error} onRetry={apps.retry} />
                : apps.loading ? <Loading />
                  : apps.apps.length ? <WrapGrid apps={kind === "all" ? apps.apps.slice(0, 12) : apps.apps} />
                    : <Message text={`No apps match “${q}”.`} />}
            </View>
          </>
        )}
        {ready && kind !== "apps" && !live.data && (live.error ? <Message text={live.error} onRetry={live.retry} /> : <Loading />)}
        {ready && (kind === "all" || kind === "devs") && live.data && (
          <>
            {kind === "all" && live.data.developers.length > 0 && <Text style={heading}>Developers</Text>}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, flexWrap: kind === "devs" ? "wrap" : "nowrap" }}>
              {live.data.developers.map((d) => (
                <Pressable key={d.login} onPress={() => router.push({ pathname: "/developer/[login]", params: { login: d.login } })} style={{ width: 96, alignItems: "center", gap: 6 }}>
                  <Image source={d.avatar} style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.surface }} />
                  <Text translate={false} numberOfLines={1} style={{ color: c.text, fontSize: 13 }}>{d.login}</Text>
                </Pressable>
              ))}
            </ScrollView>
            {kind === "devs" && !live.data.developers.length && <Message text={`No developers match “${q}”.`} />}
          </>
        )}
        {ready && (kind === "all" || kind === "repos") && live.data && live.data.repos.length > 0 && (
          <>
            <Text style={heading}>Repositories</Text>
            <View style={{ paddingHorizontal: 16 }}><WrapGrid apps={live.data.repos} /></View>
          </>
        )}
        {ready && kind === "repos" && live.data && !live.data.repos.length && <Message text={`No repositories match “${q}”.`} />}
      </Scroll>
    </>
  );
}
