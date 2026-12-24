import { Text } from "@/components/Text";
import type { AppSummary, HomeResponse } from "@getfoss/shared/api";
import { type PlatformId, PLATFORMS } from "@getfoss/shared/platforms";
import { Link, router, Stack } from "expo-router";
import { Fragment, useState } from "react";
import { Platform, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Scroll } from "@/components/Scroll";
import { AdNotice } from "@/components/AdNotice";
import { AppTile } from "@/components/AppTile";
import { HeaderButton } from "@/components/HeaderButton";
import { Hero } from "@/components/Hero";
import { Loading } from "@/components/Loading";
import { Message } from "@/components/Message";
import { NativeAdCard } from "@/components/NativeAdCard";
import { useApi } from "@/lib/api";
import { useSettings } from "@/lib/settings";
import { useTheme } from "@/lib/theme";

function Row({ title, apps, platform }: { title: string; apps: AppSummary[]; platform?: PlatformId }) {
  const { c } = useTheme();
  if (!apps.length) return null;
  return (
    <View style={{ gap: 12 }}>
      <View style={styles.head}>
        <Text style={[styles.heading, { color: c.text }]}>{title}</Text>
        {platform && (
          <Link href={{ pathname: "/browse", params: { platform } }} style={{ color: c.accent, fontSize: 15, fontWeight: "600" }}>See all</Link>
        )}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.strip}>
        {apps.map((a) => <AppTile key={`${a.owner}/${a.name}`} app={a} width={156} />)}
      </ScrollView>
    </View>
  );
}

export default function Discover() {
  const { data, error, retry } = useApi<HomeResponse>("/api/v1/home");
  const { first } = useSettings(); // the platform chosen in Settings leads
  const { c } = useTheme();
  const [scrolled, setScrolled] = useState(false); // the last ad is not requested for someone who never scrolls
  const insets = useSafeAreaInsets();
  const android = Platform.OS === "android";
  const settings = <HeaderButton label="Settings" ios="gearshape" android="settings" onPress={() => router.push("/settings")} />;
  const platforms = data ? [...data.platforms].sort((a, b) => Number(b.id === first) - Number(a.id === first)) : [];
  const page = (
    <Scroll contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.page} onScrollBeginDrag={() => setScrolled(true)}>
      {!android && <Stack.Screen options={{ headerRight: () => settings }} />}
      <Hero />
      <AdNotice />
      {!data && (error ? <Message text={error} onRetry={retry} /> : <Loading />)}
      {data && (
        <>
          <Row title="Sponsored" apps={data.sponsored} />
          <Row title="Editor’s picks" apps={data.picks} />
          {platforms.map((p, i) => (
            <Fragment key={p.id}>
              <Row title={PLATFORMS[p.id].label} apps={p.apps} platform={p.id} />
              {i === 0 && <View style={{ paddingHorizontal: 16 }}><NativeAdCard /></View>}
            </Fragment>
          ))}
          {scrolled && <View style={{ paddingHorizontal: 16 }}><NativeAdCard /></View>}
        </>
      )}
    </Scroll>
  );
  if (!android) return page; // iOS needs the scroll view first, for its large title
  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={[styles.bar, { marginTop: insets.top }]}>
        <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>GetFoss</Text>
        {settings}
      </View>
      {page}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { height: 64, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 },
  title: { fontSize: 24, fontWeight: "700" },
  page: { paddingTop: 8, paddingBottom: 40, gap: 28 },
  strip: { paddingHorizontal: 16, gap: 12 },
  head: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", paddingHorizontal: 16 },
  heading: { fontSize: 22, fontWeight: Platform.OS === "android" ? "800" : "700" },
});
