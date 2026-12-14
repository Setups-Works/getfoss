import { useT } from "@/lib/translate";
import { Text } from "@/components/Text";
import type { DetailResponse } from "@getfoss/shared/api";
import { bytes } from "@getfoss/shared/format";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AppIcon } from "@/components/AppIcon";
import { Card } from "@/components/Card";
import { Message } from "@/components/Message";
import { Scroll } from "@/components/Scroll";
import { get } from "@/lib/api";
import { canManage, cancel, download, install, type Install, openApp, refresh, uninstall, useInstalls } from "@/lib/installs";
import { useTheme } from "@/lib/theme";

type Update = { tag: string; url: string; sha256?: string };

/**
 * For each app here, whether the malware scan has since flagged it, and for installed ones a newer APK
 * than the one GetFoss installed, if the project has one.
 */
function useChecks(items: Install[]) {
  const [checks, setChecks] = useState<{ updates: Record<string, Update>; held: Record<string, boolean> }>({ updates: {}, held: {} });
  const key = items.map((i) => `${i.app.owner}/${i.app.name}@${i.phase === "installed" ? (i.installedTag ?? "") : ""}`).join();
  useEffect(() => {
    let gone = false;
    const updates: Record<string, Update> = {};
    const held: Record<string, boolean> = {};
    Promise.all(
      key.split(",").filter(Boolean).map(async (entry) => {
        const [repo, tag] = entry.split(/@(.*)/s);
        const detail = await get<DetailResponse>(`/api/v1/apps/${repo}`).catch(() => null);
        if (detail?.security?.state === "held") held[repo] = true;
        const apk = detail?.downloads.find((d) => d.platform === "android");
        if (tag && detail?.release && apk && detail.release.tag !== tag) updates[repo] = { tag: detail.release.tag, url: apk.url, sha256: apk.sha256 };
      }),
    ).then(() => !gone && setChecks({ updates, held }));
    return () => {
      gone = true;
    };
  }, [key]);
  return checks;
}

function Button({ label, primary, onPress }: { label: string; primary?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="button" android_ripple={{ color: "rgba(127,127,127,0.3)", foreground: true }} onPress={onPress} style={[styles.button, { backgroundColor: primary ? c.accent : c.surface2 }]}>
      <Text style={{ color: primary ? "#fff" : c.text, fontSize: 14, fontWeight: "600" }}>{label}</Text>
    </Pressable>
  );
}

function Entry({ item, update, held }: { item: Install; update?: Update; held?: boolean }) {
  const { c } = useTheme();
  const { app, packageName } = item;
  const repo = `${app.owner}/${app.name}`;
  const percent = Math.round(item.progress * 100);
  const note = held ? "Flagged by the malware scan"
    : item.phase === "downloading" ? (item.total > 0 ? `Downloading ${percent}% of ${bytes(item.total)}` : "Starting download…")
      : item.phase === "checking" ? "Checking the file’s fingerprint…"
      : item.phase === "ready" ? `${item.tag} downloaded`
        : item.phase === "failed" ? "Download failed"
          : update ? `${item.installedTag} → ${update.tag}`
            : (item.installed?.versionName ?? item.installedTag ?? "Installed");
  return (
    <View style={styles.entry}>
      <Pressable accessibilityRole="link" onPress={() => router.push({ pathname: "/app/[owner]/[repo]", params: { owner: app.owner, repo: app.name } })} style={styles.head}>
        <AppIcon app={{ name: app.name, platform: app.platform ?? "android", icon: app.icon ?? `https://github.com/${app.owner}.png?size=128` }} size={52} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text translate={false} numberOfLines={1} style={{ color: c.text, fontSize: 16, fontWeight: "700" }}>{app.name}</Text>
          <Text numberOfLines={1} style={{ color: held ? c.danger : c.text2, fontSize: 13 }}>{note}</Text>
          {item.phase === "downloading" && (
            <View style={[styles.track, { backgroundColor: c.surface2 }]}>
              <View style={[styles.fill, { width: `${percent}%`, backgroundColor: c.accent }]} />
            </View>
          )}
        </View>
      </Pressable>
      <View style={styles.actions}>
        {item.phase === "downloading" && <Button label="Cancel" onPress={() => cancel(repo)} />}
        {item.phase === "ready" && <><Button label="Delete" onPress={() => cancel(repo)} />{!held && <Button primary label="Install" onPress={() => install(repo)} />}</>}
        {item.phase === "failed" && <Button label="Remove" onPress={() => cancel(repo)} />}
        {item.phase === "installed" && packageName && (
          <>
            <Button label="Uninstall" onPress={() => uninstall(packageName)} />
            {!held && (update
              ? <Button primary label="Update" onPress={() => download(app, update.url, update.sha256)} />
              : <Button primary label="Open" onPress={() => openApp(packageName)} />)}
          </>
        )}
      </View>
    </View>
  );
}

/** The app manager: downloads, updates and the apps installed through GetFoss. */
export default function YourApps() {
  const t = useT();
  const items = Object.entries(useInstalls());
  const { updates, held } = useChecks(items.map(([, item]) => item));
  useEffect(() => refresh(), []);

  const groups = [
    { title: "Downloads", entries: items.filter(([, i]) => i.phase !== "installed") },
    { title: "Updates available", entries: items.filter(([repo, i]) => i.phase === "installed" && updates[repo]) },
    { title: "Installed", entries: items.filter(([repo, i]) => i.phase === "installed" && !updates[repo]) },
  ];
  return (
    <Scroll contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: t("Your apps") }} />
      {!canManage && <Message text="Installing apps needs the installed GetFoss Android app. It does not work inside Expo Go." />}
      {canManage && !items.length && <Message text="Apps you install with GetFoss show up here." />}
      {groups.map(({ title, entries }) =>
        entries.length ? (
          <Card key={title} title={title}>
            {entries.map(([repo, item]) => <Entry key={repo} item={item} update={updates[repo]} held={held[repo]} />)}
          </Card>
        ) : null,
      )}
    </Scroll>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16, paddingBottom: 40 },
  entry: { paddingVertical: 10, gap: 10 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  actions: { flexDirection: "row", justifyContent: "flex-end", gap: 8 },
  button: { height: 40, minWidth: 96, paddingHorizontal: 18, borderRadius: 20, overflow: "hidden", alignItems: "center", justifyContent: "center" },
  track: { height: 6, borderRadius: 3, overflow: "hidden", marginTop: 4 },
  fill: { height: 6, borderRadius: 3 },
});
