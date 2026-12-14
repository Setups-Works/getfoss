import { Text } from "@/components/Text";
import { ADVISORY_STATUS, advisoryNote, FILE_RESULT, SECURITY_NOTE, securitySummary, type Security, type Tone } from "@getfoss/shared/security";
import { ago } from "@getfoss/shared/format";
import { radius } from "@getfoss/shared/theme";
import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { openLink } from "@/lib/links";
import { useTheme } from "@/lib/theme";
import { Card } from "./Card";

const ICON = {
  ok: { ios: "checkmark.shield", android: "verified_user" },
  warn: { ios: "exclamationmark.triangle", android: "warning" },
  bad: { ios: "exclamationmark.triangle", android: "warning" },
  unknown: { ios: "questionmark.circle", android: "help" },
} as const;

/** The verdict in one box; also stands where the download button was when downloads are held. */
export function SecurityBanner({ security }: { security: Security }) {
  const { c } = useTheme();
  const { tone, title, detail } = securitySummary(security);
  const color: Record<Tone, string> = { ok: c.accent, warn: c.warning, bad: c.danger, unknown: c.text2 };
  return (
    <View accessibilityRole={tone === "bad" ? "alert" : "summary"} style={[styles.banner, { backgroundColor: c.surface2, borderColor: tone === "bad" || tone === "warn" ? color[tone] : "transparent" }]}>
      <SymbolView name={ICON[tone]} size={22} tintColor={color[tone]} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ color: c.text, fontSize: 15, fontWeight: "700" }}>{title}</Text>
        <Text style={{ color: c.text2, fontSize: 14, lineHeight: 20 }}>{detail}</Text>
      </View>
    </View>
  );
}

/** What was checked about an app, as the website's app page shows it. */
export function SecurityCard({ security }: { security: Security }) {
  const { c } = useTheme();
  const [all, setAll] = useState(false);
  const { files, advisories, scorecard, scannedAt } = security;
  const heading = [styles.heading, { color: c.text }];
  const text = { color: c.text2, fontSize: 14, lineHeight: 20 };
  const link = { color: c.accent, fontSize: 14, fontWeight: "600" as const };
  return (
    <Card title="Security checks">
      <SecurityBanner security={security} />

      {files.length > 0 && <Text style={heading}>Malware scan{scannedAt ? ` · ${ago(scannedAt).toLowerCase()}` : ""}</Text>}
      {files.map((f) => (
        <View key={f.sha256 ?? f.name} style={styles.row}>
          <View style={styles.line}>
            <Text translate={false} style={{ flex: 1, color: c.text, fontSize: 14 }}>{f.name}</Text>
            <Text style={[styles.tag, { color: f.result === "flagged" ? "#fff" : c.text, backgroundColor: f.result === "flagged" ? c.danger : c.surface3 }]}>{FILE_RESULT[f.result]}</Text>
          </View>
          {(f.threat || f.note || f.attested) && <Text style={{ color: c.text2, fontSize: 12 }}>{[f.threat, f.note, f.attested && "GitHub holds a build attestation for this file"].filter(Boolean).join(" · ")}</Text>}
        </View>
      ))}

      <Text style={heading}>Known vulnerabilities</Text>
      <Text style={text}>{advisoryNote(advisories)}</Text>
      {all && advisories?.map((a) => (
        <View key={a.id} style={styles.row}>
          <Text accessibilityRole="link" style={link} onPress={() => openLink(a.url)}>{a.summary}</Text>
          <Text style={{ color: a.status === "affected" ? c.danger : c.text2, fontSize: 12 }}>{[ADVISORY_STATUS[a.status], a.severity !== "unknown" && `${a.severity} severity`, a.patched && `fixed in ${a.patched}`].filter(Boolean).join(" · ")}</Text>
        </View>
      ))}
      {!!advisories?.length && <Text style={[link, { marginTop: 8 }]} onPress={() => setAll(!all)}>{all ? "Hide advisories" : "Show advisories"}</Text>}

      <Text style={heading}>Project practices</Text>
      {scorecard ? (
        <Text style={text}>
          <Text accessibilityRole="link" style={link} onPress={() => openLink(scorecard.url)}>OpenSSF Scorecard {scorecard.score.toFixed(1)}/10</Text>. It rates how the project is developed, not whether the app is safe.
        </Text>
      ) : <Text style={text}>No OpenSSF Scorecard for this project.</Text>}

      <Text style={{ color: c.text2, fontSize: 12, lineHeight: 18, marginTop: 14 }}>{SECURITY_NOTE}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  banner: { flexDirection: "row", gap: 10, padding: 12, borderRadius: radius.button, borderWidth: 1 },
  heading: { fontSize: 14, fontWeight: "700", marginTop: 16, marginBottom: 4 },
  row: { paddingVertical: 6, gap: 4 },
  line: { flexDirection: "row", alignItems: "center", gap: 8 },
  tag: { fontSize: 12, fontWeight: "600", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, overflow: "hidden" },
});
