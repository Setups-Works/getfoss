import { Text } from "@/components/Text";
import { LOCALES } from "@getfoss/shared/locales";
import { PLATFORM_ORDER, PLATFORMS } from "@getfoss/shared/platforms";
import { colors, radius } from "@getfoss/shared/theme";
import { Image } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";
import { openAdsSheet } from "@/components/AdsSheet";
import { FilterBar } from "@/components/FilterBar";
import { Scroll } from "@/components/Scroll";
import { Control, Row, type RowIcon, Section } from "@/components/Section";
import { SponsorSection } from "@/components/SponsorSection";
import { API_URL } from "@/lib/api";
import { canManage } from "@/lib/installs";
import { openLink } from "@/lib/links";
import { ACCENTS, type AccentName, type LinkPref, setSetting, type ThemePref, useSettings } from "@/lib/settings";
import { useTheme } from "@/lib/theme";
import { type AppRelease, findRelease, REPO_NAME, startUpdate, VERSION } from "@/lib/update";

const SITE = "https://getfoss.space";
const REPO = `https://github.com/${REPO_NAME}`;
const THEMES: { value: ThemePref; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];
const LINKS: { value: LinkPref; label: string }[] = [
  { value: "app", label: "Inside the app" },
  { value: "browser", label: "Phone’s browser" },
];
const STATS: { value: "on" | "off"; label: string }[] = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
];
const PLATFORM_OPTIONS = PLATFORM_ORDER.map((id) => ({ value: id, label: PLATFORMS[id].label }));

const icon = (ios: RowIcon["ios"], android: RowIcon["android"], color: string): RowIcon => ({ ios, android, color });
const BLUE = "#0C85FF", GREEN = "#2FA84F", PURPLE = "#8A4FD8", ORANGE = "#E8871E", RED = "#E0484D", GRAY = "#7A818C";

export default function SettingsScreen() {
  const { c, dark } = useTheme();
  const { theme, first, accent, links, stats, ads, lang } = useSettings();
  const [cleared, setCleared] = useState(false);
  const [update, setUpdate] = useState<{ text: string; release?: AppRelease }>();

  const clearCache = async () => {
    await Promise.all([Image.clearMemoryCache(), Image.clearDiskCache()]);
    setCleared(true);
  };

  // compares with the newest GitHub release that carries an Android app file
  const checkUpdate = async () => {
    if (update?.release) {
      // the built Android app installs it here; elsewhere the release page opens
      return canManage ? startUpdate(update.release) : openLink(`${REPO}/releases/tag/${update.release.tag}`);
    }
    setUpdate({ text: "Checking…" });
    try {
      const release = await findRelease();
      if (!release) setUpdate({ text: "No app release yet" });
      else if (!release.newer) setUpdate({ text: "Up to date" });
      else setUpdate({ text: canManage ? `Install ${release.tag}` : `${release.tag} available`, release });
    } catch {
      setUpdate({ text: "Could not check" });
    }
  };

  return (
    <Scroll contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.page}>
      <View style={[styles.about, { backgroundColor: c.surface }]}>
        <Image source={require("../../../assets/images/icon.png")} style={styles.logo} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={[styles.name, { color: c.text }]}>GetFoss</Text>
          <Text style={{ color: c.text2, fontSize: 14 }}>Free and open-source apps · {VERSION}</Text>
        </View>
      </View>

      <Section title="Appearance">
        <Control label="Theme" icon={icon("circle.lefthalf.filled", "contrast", PURPLE)}>
          <FilterBar options={THEMES} value={theme} onChange={(v) => setSetting("theme", v)} />
        </Control>
        <Control label="Accent colour" icon={icon("paintpalette", "palette", ORANGE)}>
          <View style={styles.swatches}>
            {(Object.keys(ACCENTS) as AccentName[]).map((name) => {
              const color = (ACCENTS[name] ?? { light: colors.light.accent, dark: colors.dark.accent })[dark ? "dark" : "light"];
              return (
                <Pressable
                  key={name}
                  accessibilityRole="radio"
                  accessibilityLabel={name}
                  accessibilityState={{ checked: name === accent }}
                  onPress={() => setSetting("accent", name)}
                  style={[styles.ring, { borderColor: name === accent ? color : "transparent" }]}
                >
                  <View style={[styles.swatch, { backgroundColor: color }]} />
                </Pressable>
              );
            })}
          </View>
        </Control>
      </Section>

      <Section title="Language" note="Other languages are translated by Google Translate: the text on screen is sent to Google.">
        <View style={styles.languages}>
          {LOCALES.map((l) => (
            <Pressable
              key={l.code}
              accessibilityRole="radio"
              accessibilityState={{ checked: l.code === lang }}
              onPress={() => setSetting("lang", l.code)}
              style={[styles.language, { backgroundColor: l.code === lang ? c.accent : c.surface2 }]}
            >
              <Text translate={false} style={{ color: l.code === lang ? "#fff" : c.text, fontSize: 15, fontWeight: "600" }}>{l.label}</Text>
            </Pressable>
          ))}
        </View>
      </Section>

      <Section title="Browsing">
        <Control label="Show first on Discover" icon={icon("square.stack", "layers", BLUE)}>
          <FilterBar options={PLATFORM_OPTIONS} value={first} onChange={(v) => setSetting("first", v)} />
        </Control>
        <Control label="Open links" icon={icon("safari", "open_in_browser", GREEN)}>
          <FilterBar options={LINKS} value={links} onChange={(v) => setSetting("links", v)} />
        </Control>
      </Section>

      <Section title="App">
        <Row label="Check for updates" value={update?.text} icon={icon("arrow.down.circle", "system_update", GREEN)} onPress={checkUpdate} />
        <Row label="Ads" value={ads === "on" ? "On" : "Off"} icon={icon("megaphone", "campaign", ORANGE)} onPress={openAdsSheet} />
        <Row label="Clear image cache" value={cleared ? "Cleared" : undefined} icon={icon("trash", "delete", RED)} onPress={clearCache} />
      </Section>

      <Section title="Privacy" note="Counts installs, days the app is opened and downloads, so we know how GetFoss is used. Nothing identifies you or your phone.">
        <Control label="Anonymous counts" icon={icon("chart.bar", "bar_chart", BLUE)}>
          <FilterBar options={STATS} value={stats} onChange={(v) => setSetting("stats", v)} />
        </Control>
      </Section>

      <SponsorSection />

      <Section title="GetFoss">
        <Row label="Submit an app" icon={icon("plus.circle", "add_circle", BLUE)} onPress={() => router.push("/submit")} />
        <Row label="Website" icon={icon("globe", "public", PURPLE)} onPress={() => openLink(SITE)} />
        <Row label="Source code" icon={icon("chevron.left.forwardslash.chevron.right", "code", GRAY)} onPress={() => openLink(REPO)} />
        <Row label="Report a problem" icon={icon("exclamationmark.bubble", "bug_report", ORANGE)} onPress={() => openLink(`${REPO}/issues`)} />
        <Row label="Share GetFoss" icon={icon("square.and.arrow.up", "share", GREEN)} onPress={() => void Share.share({ message: `GetFoss: free and open-source apps ${SITE}` })} />
      </Section>

      <Section title="About" note="GetFoss links to each project's own release files and hosts none itself. Ads help keep it free; turn them off under App › Ads.">
        <Row label="About GetFoss" icon={icon("info.circle", "info", BLUE)} onPress={() => router.push("/about")} />
        <Row label="Contact" icon={icon("envelope", "mail", GREEN)} onPress={() => openLink(`${SITE}/contact`)} />
        <Row label="Privacy policy" icon={icon("hand.raised", "shield", PURPLE)} onPress={() => openLink(`${SITE}/privacy`)} />
        <Row label="Terms" icon={icon("doc.text", "description", GRAY)} onPress={() => openLink(`${SITE}/terms`)} />
        <Row label="Licence" value="MIT" icon={icon("checkmark.shield", "verified_user", GREEN)} onPress={() => openLink(`${REPO}/blob/main/LICENSE`)} />
        <Row label="Data from" value={API_URL.replace(/^https?:\/\//, "")} icon={icon("server.rack", "dns", GRAY)} />
      </Section>
    </Scroll>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 24 },
  about: { flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderRadius: radius.card + 8, borderCurve: "continuous" },
  logo: { width: 60, height: 60, borderRadius: 14 },
  name: { fontSize: 22, fontWeight: "700" },
  languages: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 14 },
  language: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 19 },
  swatches: { flexDirection: "row", gap: 10, paddingHorizontal: 14, paddingVertical: 8 },
  ring: { padding: 3, borderWidth: 2, borderRadius: 22 },
  swatch: { width: 32, height: 32, borderRadius: 16 },
});
