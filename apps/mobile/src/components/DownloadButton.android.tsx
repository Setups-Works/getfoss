import { useT } from "@/lib/translate";
import { Text } from "@/components/Text";
import { Box, DropdownMenu, DropdownMenuItem, HorizontalDivider, Host, Text as MenuText } from "@expo/ui/jetpack-compose";
import { size as boxSize } from "@expo/ui/jetpack-compose/modifiers";
import type { ReleaseItem } from "@getfoss/shared/api";
import { bytes } from "@getfoss/shared/format";
import { router } from "expo-router";
import { SymbolView } from "expo-symbols";
import { useEffect, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import { get } from "@/lib/api";
import { canManage, cancel, findInstalled, install, openApp, uninstall, useInstalls } from "@/lib/installs";
import { useTheme } from "@/lib/theme";
import type { DownloadButtonProps } from "./DownloadButton";

const HEIGHT = 56;
const INNER = 4; // Material's inner corners for the medium size
const PRESSED = 12;

/** A package of this app already on the phone that GetFoss did not install. */
function useFound(playId?: string | null) {
  const [found, setFound] = useState<string>();
  useEffect(() => {
    const check = () => setFound(playId && findInstalled(playId) ? playId : undefined);
    check();
    const sub = AppState.addEventListener("change", (state) => state === "active" && check());
    return () => sub.remove();
  }, [playId]);
  return found;
}

function Pill({ label, primary, onPress }: { label: string; primary?: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      android_ripple={{ color: "rgba(127,127,127,0.3)", foreground: true }}
      onPress={onPress}
      style={[styles.half, styles.pill, { backgroundColor: primary ? c.accent : c.surface2 }]}
    >
      <Text numberOfLines={1} adjustsFontSizeToFit style={[styles.label, { color: primary ? "#fff" : c.text }]}>{label}</Text>
    </Pressable>
  );
}

/**
 * Android's main button, in the manner of Play: Install, a progress bar while downloading, then Open
 * and Uninstall (or Update).
 */
export function DownloadButton(props: DownloadButtonProps) {
  const { c } = useTheme();
  const item = useInstalls()[props.repo];
  const found = useFound(props.playId);

  if (item?.phase === "downloading") {
    const percent = Math.round(item.progress * 100);
    return (
      <View style={styles.downloading}>
        <View style={{ flex: 1, gap: 6 }} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
          <Text numberOfLines={1} style={{ color: c.text, fontSize: 13 }}>
            {item.total > 0 ? `${percent}% of ${bytes(item.total)}` : "Starting download…"}
          </Text>
          <View style={[styles.track, { backgroundColor: c.surface2 }]}>
            <View style={[styles.fill, { width: `${percent}%`, backgroundColor: c.accent }]} />
          </View>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Cancel download" hitSlop={8} onPress={() => cancel(props.repo)} style={[styles.cancel, { backgroundColor: c.surface2 }]}>
          <SymbolView name={{ android: "close" }} size={22} tintColor={c.text} />
        </Pressable>
      </View>
    );
  }
  if (item?.phase === "checking")
    return (
      <View style={styles.downloading}>
        <Text style={{ flex: 1, color: c.text, fontSize: 14, textAlign: "center" }}>Checking the file’s fingerprint…</Text>
      </View>
    );
  if (item?.phase === "ready")
    return (
      <View style={styles.pair}>
        <Pill label="Delete" onPress={() => cancel(props.repo)} />
        <Pill primary label="Install" onPress={() => install(props.repo)} />
      </View>
    );
  const packageName = item?.phase === "installed" ? item.packageName : found;
  if (packageName) {
    const update = !!item?.installedTag && !!props.tag && item.installedTag !== props.tag;
    return (
      <View style={styles.pair}>
        <Pill label="Uninstall" onPress={() => uninstall(packageName)} />
        <Pill primary label={update ? "Update" : "Open"} onPress={() => (update ? props.onDownload(props.url, props.sha256) : openApp(packageName))} />
      </View>
    );
  }
  return <Split {...props} label={item?.phase === "failed" ? "Retry" : canManage ? "Install" : "Download"} />;
}

/**
 * A Material 3 split button (download | arrow), drawn here because Expo Go does not ship
 * Compose's SplitButtonLayout. The menu is the stock Material one and lists every recent APK.
 */
function Split({ repo, url, sha256, onDownload, label: action }: DownloadButtonProps & { label: string }) {
  const t = useT();
  const { c, dark } = useTheme();
  const [open, setOpen] = useState(false);
  const [versions, setVersions] = useState<ReleaseItem[] | "error">();

  const show = () => {
    setOpen(true);
    // releases are only fetched once somebody opens the menu (it costs GitHub allowance)
    if (!versions || versions === "error")
      get<ReleaseItem[]>(`/api/releases?repo=${encodeURIComponent(repo)}`).then(setVersions, () => setVersions("error"));
  };

  const apks = Array.isArray(versions)
    ? versions.flatMap((r) => {
        const apk = r.downloads.find((d) => d.platform === "android");
        return apk ? [{ tag: r.tag, prerelease: r.prerelease, apk }] : [];
      })
    : [];
  const note = !versions ? "Loading versions…" : versions === "error" ? "Could not load versions" : apks.length ? "" : "No other APKs";

  const item = (key: string, label: string, onPress?: () => void) => (
    <DropdownMenuItem
      key={key}
      enabled={!!onPress}
      onClick={() => {
        setOpen(false);
        onPress?.();
      }}
    >
      <DropdownMenuItem.Text>
        <MenuText>{t(label)}</MenuText>
      </DropdownMenuItem.Text>
    </DropdownMenuItem>
  );

  const ripple = { color: "rgba(255,255,255,0.25)", foreground: true };
  return (
    <View style={styles.split}>
      <Pressable
        accessibilityRole="button"
        android_ripple={ripple}
        onPress={() => onDownload(url, sha256)}
        style={({ pressed }) => [styles.half, styles.leading, pressed && styles.leadingPressed, { backgroundColor: c.accent }]}
      >
        <SymbolView name={{ android: "download" }} size={24} tintColor="#fff" />
        <Text numberOfLines={1} adjustsFontSizeToFit style={styles.label}>{action}</Text>
      </Pressable>
      <View>
        {/* sits behind the arrow so the menu has something to hang from */}
        <Host style={StyleSheet.absoluteFill} colorScheme={dark ? "dark" : "light"} seedColor={c.accent} pointerEvents="none">
          <DropdownMenu expanded={open} onDismissRequest={() => setOpen(false)}>
            <DropdownMenu.Trigger>
              <Box modifiers={[boxSize(HEIGHT, HEIGHT)]} />
            </DropdownMenu.Trigger>
            <DropdownMenu.Items>
              {note ? item("note", note) : apks.map((v) => item(v.tag, `${v.tag}${v.prerelease ? " (pre-release)" : ""} · ${bytes(v.apk.size)}`, () => onDownload(v.apk.url, v.apk.sha256)))}
              <HorizontalDivider />
              {item("all", "All versions and notes", () => router.push({ pathname: "/versions", params: { repo } }))}
            </DropdownMenu.Items>
          </DropdownMenu>
        </Host>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Other versions"
          accessibilityState={{ expanded: open }}
          android_ripple={ripple}
          onPress={show}
          // selected: the arrow half turns fully round and its icon moves to the true centre
          style={({ pressed }) => [styles.half, styles.trailing, pressed && styles.trailingPressed, open && styles.trailingOpen, { backgroundColor: c.accent }]}
        >
          <View style={!open && styles.opticalOffset}>
            <SymbolView name={{ android: open ? "keyboard_arrow_up" : "keyboard_arrow_down" }} size={26} tintColor="#fff" />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  split: { flexDirection: "row", gap: 2 },
  half: { height: HEIGHT, borderRadius: HEIGHT / 2, flexDirection: "row", alignItems: "center", justifyContent: "center", overflow: "hidden" },
  leading: { flex: 1, gap: 8, paddingHorizontal: 16, borderTopRightRadius: INNER, borderBottomRightRadius: INNER },
  leadingPressed: { borderTopRightRadius: PRESSED, borderBottomRightRadius: PRESSED },
  label: { color: "#fff", fontSize: 16, fontWeight: "500", flexShrink: 1 },
  trailing: { width: HEIGHT, borderTopLeftRadius: INNER, borderBottomLeftRadius: INNER },
  trailingPressed: { borderTopLeftRadius: PRESSED, borderBottomLeftRadius: PRESSED },
  trailingOpen: { borderTopLeftRadius: HEIGHT / 2, borderBottomLeftRadius: HEIGHT / 2 },
  opticalOffset: { transform: [{ translateX: -2 }] },
  pair: { flexDirection: "row", gap: 8 },
  pill: { flex: 1, paddingHorizontal: 8 },
  downloading: { height: HEIGHT, flexDirection: "row", alignItems: "center", gap: 10 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  cancel: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
});
