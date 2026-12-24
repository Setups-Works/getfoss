import { t } from "@/lib/translate";
import { Text } from "@/components/Text";
import { adsAllowed } from "@getfoss/shared/ads";
import type { DetailResponse } from "@getfoss/shared/api";
import { autoCategories, CATEGORIES } from "@getfoss/shared/categories";
import { ago, bytes, compact, isRecent } from "@getfoss/shared/format";
import { PLATFORMS } from "@getfoss/shared/platforms";
import { radius } from "@getfoss/shared/theme";
import { Image } from "expo-image";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Share, StyleSheet, View } from "react-native";
import { Scroll } from "@/components/Scroll";
import { ActionButton } from "@/components/ActionButton";
import { AppIcon } from "@/components/AppIcon";
import { AppTile } from "@/components/AppTile";
import { Card, Item } from "@/components/Card";
import { CopyItem, DownloadRow } from "@/components/CopyItem";
import { DownloadButton } from "@/components/DownloadButton";
import { HeaderButton } from "@/components/HeaderButton";
import { Stat } from "@/components/Icon";
import { LicenseShield } from "@/components/LicenseShield";
import { Loading } from "@/components/Loading";
import { Markdown } from "@/components/Markdown";
import { Message } from "@/components/Message";
import { NativeAdCard } from "@/components/NativeAdCard";
import { Row, Section } from "@/components/Section";
import { SecurityBanner, SecurityCard } from "@/components/SecurityCard";
import { VersionHistory } from "@/components/VersionHistory";
import { useApi } from "@/lib/api";
import { cancel, download as start, uninstall, useInstalls } from "@/lib/installs";
import { openLink as open } from "@/lib/links";
import { useTheme } from "@/lib/theme";

/** A 56dp circle holding a service's logo. */
function RoundLogo({ label, source, tint, onPress }: { label: string; source: number; tint?: string; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} android_ripple={{ color: c.surface3 }} style={[styles.round, { backgroundColor: c.surface2 }]}>
      <Image source={source} style={styles.roundLogo} tintColor={tint} />
    </Pressable>
  );
}

export default function AppDetail() {
  const { owner, repo, download: asked } = useLocalSearchParams<{ owner: string; repo: string; download?: string }>();
  const { c } = useTheme();
  const { data, error, retry } = useApi<DetailResponse>(`/api/v1/apps/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`);
  const [allNotes, setAllNotes] = useState(false);
  const [allFiles, setAllFiles] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const onPhone = useInstalls();

  // "Download" tapped on the website (getfoss://app/owner/name?download=1). Any web page can make such a
  // link, so it only ever asks, and the file is the one this app's own server lists for the repo.
  useEffect(() => {
    if (asked !== "1" || !data) return;
    router.setParams({ download: undefined });
    const apk = Platform.OS === "android" ? data.downloads.find((d) => d.platform === "android") : undefined;
    if (!apk) return;
    const { app } = data;
    Alert.alert(`${t("Download")} ${app.name}?`, `From github.com/${app.owner}/${app.name} · ${bytes(apk.size)}`, [
      { text: t("Cancel"), style: "cancel" },
      { text: t("Download"), onPress: () => start(app, apk.url, apk.sha256) },
    ]);
  }, [asked, data]);

  if (!data)
    return <Scroll contentInsetAdjustmentBehavior="automatic">{error ? <Message text={error} onRetry={retry} /> : <Loading />}</Scroll>;

  const { app, downloads, screenshots, installs, similar, release, files = [], playId, security } = data;
  const fullName = `${app.owner}/${app.name}`;
  // flagged by the malware scan: nothing to download, but what is on the phone can still be removed
  const held = security?.state === "held";
  const here = onPhone[fullName];
  // APKs are downloaded and installed inside the app; other files open in the browser
  const download = (url: string, sha256?: string) => start(app, url, sha256);
  const categories = autoCategories({ fullName, topics: app.topics, description: app.description });
  // only a file this phone can open becomes the main button
  const mine = Platform.OS === "android" ? downloads.find((d) => d.platform === "android") : undefined;
  const platforms = downloads.map((d) => PLATFORMS[d.platform].label);
  const showAds = !held && adsAllowed(app);
  // The first ad goes as high as it can with the security card or the screenshots still between it and the
  // download button. A page with neither puts it under the notes, unless those have download links of their own.
  const adBeforeNotes = !!security || screenshots.length > 0;
  const adAfterNotes = !adBeforeNotes && !!release?.notes && !/download/i.test(release.notes);
  const long = (release?.notes.length ?? 0) > 600;
  const more = { color: c.accent, fontSize: 15, fontWeight: "600" as const, marginTop: 12 };

  return (
    <Scroll contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.page} onScrollBeginDrag={() => setScrolled(true)}>
      <Stack.Screen
        options={{
          title: "",
          headerRight: () => (
            <HeaderButton label="Share" ios="square.and.arrow.up" android="share" onPress={() => void Share.share({ message: `${app.name}: https://getfoss.space/app/${fullName}` })} />
          ),
        }}
      />
      <Card>
        <View style={{ gap: 12 }}>
          <AppIcon app={app} size={96} />
          {isRecent(app.pushedAt) && <Text style={[styles.badge, { backgroundColor: c.success }]}>UPDATED</Text>}
          <View style={styles.titleRow}>
            <Text translate={false} style={[styles.title, { color: c.text }]}>{app.name}</Text>
            <LicenseShield license={app.license} size={24} />
          </View>
          {(release?.tag ?? app.version) ? <Text style={[styles.version, { color: c.text2 }]}>Version {(release?.tag ?? app.version)!.replace(/^v/i, "")}</Text> : null}
          <View style={styles.stats}>
            <Stat icon="star" label="Stars" value={compact(app.stars)} color={c.text2} />
            <Stat icon="fork" label="Forks" value={compact(app.forks)} color={c.text2} />
            <Stat icon="clock" value={`Updated ${ago(app.pushedAt).toLowerCase()}`} color={c.text2} />
          </View>
          <Text style={[styles.body, { color: c.text }]}>{app.description || "No description provided."}</Text>
          {app.topics.length > 0 && (
            <View style={styles.tags}>
              {app.topics.slice(0, 10).map((t) => (
                <Pressable key={t} onPress={() => router.push({ pathname: "/browse", params: { q: t } })}>
                  <Text translate={false} style={[styles.tag, { color: c.text, backgroundColor: c.surface2 }]}>{t}</Text>
                </Pressable>
              ))}
            </View>
          )}
        </View>
      </Card>

      <View style={{ gap: 10 }}>
        {held && security && <SecurityBanner security={security} />}
        {held && here?.phase === "installed" && here.packageName ? <ActionButton primary label="Uninstall" onPress={() => uninstall(here.packageName!)} /> : null}
        {held && here && here.phase !== "installed" ? <ActionButton primary label="Delete downloaded file" onPress={() => cancel(fullName)} /> : null}
        {/* GitHub and Google Play are logos in circles beside the main button (Google Play: Android only) */}
        <View style={styles.downloadRow}>
          <View style={{ flex: 1 }}>
            {mine
              ? <DownloadButton repo={fullName} url={mine.url} sha256={mine.sha256} size={mine.size} tag={release?.tag} playId={playId} onDownload={download} />
              : <ActionButton primary={!held} label="View on GitHub" onPress={() => open(app.url)} />}
          </View>
          {mine && <RoundLogo label="View on GitHub" source={require("../../../../../assets/github.svg")} tint={c.text} onPress={() => open(app.url)} />}
          {!held && playId && Platform.OS === "android" ? <RoundLogo label="Get it on Google Play" source={require("../../../../../assets/google-play.svg")} onPress={() => download(`https://play.google.com/store/apps/details?id=${playId}`)} /> : null}
        </View>
        {app.homepage ? <ActionButton label="Website" onPress={() => open(app.homepage!)} /> : null}
      </View>

      {security && <SecurityCard security={security} />}

      {screenshots.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
          {screenshots.map((s) => (
            <Pressable key={s} accessibilityLabel="Open screenshot" onPress={() => open(s)}>
              <Image source={s} style={[styles.shot, { backgroundColor: c.surface }]} contentFit="contain" />
            </Pressable>
          ))}
        </ScrollView>
      )}

      {showAds && adBeforeNotes && <NativeAdCard />}

      {release?.notes ? (
        <Card title={`What’s new in ${release.tag}`}>
          <View style={long && !allNotes ? styles.clip : undefined}>
            <Markdown text={release.notes} />
          </View>
          {long && <Text style={more} onPress={() => setAllNotes(!allNotes)}>{allNotes ? "Show less" : "Read more"}</Text>}
        </Card>
      ) : null}

      {showAds && adAfterNotes && <NativeAdCard />}

      <Section title="Details">
        <Row glyph="tag" label="Version" value={release?.tag ?? app.version ?? "—"} />
        {release && <Row glyph="clock" label="Released" value={ago(release.date)} />}
        <Row glyph="person" label="Developer" raw value={app.owner} onPress={() => router.push({ pathname: "/developer/[login]", params: { login: app.owner } })} />
        {categories.map((id) => (
          <Row key={id} glyph="grid" label="Category" value={CATEGORIES[id].label} onPress={() => router.push({ pathname: "/browse", params: { category: id } })} />
        ))}
        <Row glyph="law" label="License" value={app.license || "Not specified"} />
        <Row glyph="download" label="Platforms" value={platforms.length ? platforms.join(", ") : installs.length ? "Command line" : "Source code"} />
        {app.language ? <Row glyph="code" label="Language" raw value={app.language} /> : null}
        {playId ? <Row glyph="box" label="Package" value={playId} /> : null}
      </Section>

      {(downloads.length > 0 || files.length > 0) && (
        <Card title="Downloads">
          {downloads.map((d) => <Item key={d.platform} icon={d.platform} title={PLATFORMS[d.platform].label} sub={d.name} right={bytes(d.size)} onPress={() => download(d.url, d.sha256)} />)}
          {allFiles && files.map((f) => <Item key={f.name} title={f.name} right={bytes(f.size)} onPress={() => download(f.url, f.sha256)} />)}
          {files.length > 0 && <Text style={more} onPress={() => setAllFiles(!allFiles)}>{allFiles ? "Hide other files" : `${files.length} more files`}</Text>}
        </Card>
      )}

      {!held && <VersionHistory repo={fullName} onDownload={download} />}

      {!held && (
        <Card small title="Get the source">
          <CopyItem label="git" cmd={`git clone ${app.url}.git`} />
          <CopyItem label="ssh" cmd={`git clone git@github.com:${fullName}.git`} />
          <DownloadRow title="Download ZIP" sub="Latest source, no git needed" onPress={() => download(`${app.url}/archive/HEAD.zip`)} />
        </Card>
      )}

      {installs.length > 0 && (
        <Card small title="Install from the command line">
          {installs.map((i) => <CopyItem key={i.cmd} cmd={i.cmd} label={i.manager} />)}
        </Card>
      )}

      {similar.length > 0 && (
        <View style={{ gap: 12 }}>
          <Text style={[styles.heading, { color: c.text }]}>Similar apps</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
            {similar.map((a) => <AppTile key={`${a.owner}/${a.name}`} app={a} width={156} />)}
          </ScrollView>
        </View>
      )}

      {/* the similar apps keep the ad away from the download buttons, so no ad without them */}
      {scrolled && showAds && similar.length > 0 && <NativeAdCard />}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16, paddingBottom: 40 },
  version: { fontSize: 15, marginTop: -6 },
  stats: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6 },
  downloadRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  round: { width: 56, height: 56, borderRadius: 28, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  roundLogo: { width: 26, height: 26 },
  badge: { alignSelf: "flex-start", color: "#fff", fontSize: 12, fontWeight: "700", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, overflow: "hidden" },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flexShrink: 1, fontSize: 30, fontWeight: Platform.OS === "android" ? "800" : "700" },
  body: { fontSize: 16, lineHeight: 24 },
  tags: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tag: { fontSize: 13, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 14, overflow: "hidden" },
  heading: { fontSize: 20, fontWeight: "700" },
  shot: { width: 240, height: 300, borderRadius: radius.card },
  clip: { maxHeight: 220, overflow: "hidden" },
});
