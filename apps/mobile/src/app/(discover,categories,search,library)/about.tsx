import { Text } from "@/components/Text";
import { radius } from "@getfoss/shared/theme";
import Constants from "expo-constants";
import { Image } from "expo-image";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { Scroll } from "@/components/Scroll";
import { Row, type RowIcon, Section } from "@/components/Section";
import { openLink } from "@/lib/links";
import { useTheme } from "@/lib/theme";

const SITE = "https://getfoss.space";
const REPO = "https://github.com/Setups-Works/getfoss";
const VERSION = Constants.expoConfig?.version ?? "dev";
const icon = (ios: RowIcon["ios"], android: RowIcon["android"], color: string): RowIcon => ({ ios, android, color });

// the same story as the website's /about page
const PARTS = [
  {
    title: "How it works",
    text: "GetFoss doesn’t host any files. Every day it scans public GitHub repositories, keeps the ones with an open-source licence, and reads each project’s latest release to find installers for each platform. Download is a direct link to that file on GitHub, so you always get the developer’s own build.",
  },
  {
    title: "What gets listed",
    text: "• Public repositories with a recognised open-source licence, not archived and not forks.\n• A published release with a file for the platform, such as .apk, .ipa, .exe, .dmg or .AppImage.\n• Web apps are self-hosted projects, linked to their site or source.",
  },
  {
    title: "A note on safety",
    text: "Listing doesn’t mean audited. GetFoss doesn’t review or scan the code or the files. Check the project page and its source before installing anything.",
  },
];

export default function AboutScreen() {
  const { c } = useTheme();
  return (
    <Scroll contentInsetAdjustmentBehavior="automatic" contentContainerStyle={styles.page}>
      <View style={styles.head}>
        <Image source={require("../../../assets/images/icon.png")} style={styles.logo} />
        <Text style={[styles.name, { color: c.text }]}>GetFoss</Text>
        <Text style={{ color: c.text2, fontSize: 14 }}>Version {VERSION}</Text>
        <Text style={[styles.lead, { color: c.text }]}>
          An app store for free and open-source software: one place to find apps for Android, iOS, Windows, macOS, Linux and the web.
        </Text>
      </View>

      {PARTS.map((part) => (
        <View key={part.title} style={[styles.card, { backgroundColor: c.surface }]}>
          <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>{part.title}</Text>
          <Text style={[styles.body, { color: c.text }]}>{part.text}</Text>
        </View>
      ))}

      <Section title="Open source, by Setups Works" note="GetFoss is itself open source under the MIT licence.">
        <Row label="Setups Works" icon={icon("person.2", "group", "#8A4FD8")} onPress={() => openLink("https://github.com/Setups-Works")} />
        <Row label="Source code" icon={icon("chevron.left.forwardslash.chevron.right", "code", "#7A818C")} onPress={() => openLink(REPO)} />
        <Row label="Website" icon={icon("globe", "public", "#0C85FF")} onPress={() => openLink(SITE)} />
        <Row label="List your app" icon={icon("plus.circle", "add_circle", "#2FA84F")} onPress={() => router.push("/submit")} />
      </Section>
    </Scroll>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, paddingBottom: 48, gap: 16 },
  head: { alignItems: "center", gap: 6, paddingVertical: 12 },
  logo: { width: 96, height: 96, borderRadius: 24, borderCurve: "continuous" },
  name: { fontSize: 28, fontWeight: "800", marginTop: 8 },
  lead: { fontSize: 16, lineHeight: 24, textAlign: "center", marginTop: 8 },
  card: { padding: 18, gap: 8, borderRadius: radius.card + 8, borderCurve: "continuous" },
  title: { fontSize: 17, fontWeight: "700" },
  body: { fontSize: 15, lineHeight: 22 },
});
