import { useT } from "@/lib/translate";
import { Text } from "@/components/Text";
import { bytes, compact } from "@getfoss/shared/format";
import type { PlatformId } from "@getfoss/shared/platforms";
import { Stack } from "expo-router";
import { useState } from "react";
import { TextInput, View } from "react-native";
import { Scroll } from "@/components/Scroll";
import { ActionButton } from "@/components/ActionButton";
import { AppIcon } from "@/components/AppIcon";
import { Stat } from "@/components/Icon";
import { Card } from "@/components/Card";
import { Loading } from "@/components/Loading";
import { post, API_URL } from "@/lib/api";
import { useTheme } from "@/lib/theme";

/** Answer of the website's /api/check. */
interface Check {
  ok: boolean;
  error?: string;
  app?: { fullName: string; stars: number; license: string; icon: string | null; platform: PlatformId | null };
  version?: string | null;
  platforms?: { id: string; label: string; file: string; size: number }[];
  checks?: { label: string; ok: boolean; detail: string }[];
  listed?: boolean;
  eligible?: boolean;
}

export default function Submit() {
  const t = useT();
  const { c } = useTheme();
  const [repo, setRepo] = useState("");
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Check>();
  const [answer, setAnswer] = useState<{ ok: boolean; text: string }>();
  const unreachable = "Couldn’t reach the server. Try again.";

  const check = async () => {
    if (!repo.trim()) return;
    setBusy(true);
    setRes(undefined);
    setAnswer(undefined);
    try {
      // this endpoint explains failures in its body, so error statuses are read too
      const r = await fetch(`${API_URL}/api/check?repo=${encodeURIComponent(repo.trim())}`);
      setRes(await r.json());
    } catch {
      setRes({ ok: false, error: unreachable });
    }
    setBusy(false);
  };

  const request = async () => {
    try {
      const r = await post<{ ok?: boolean; message?: string; error?: string }>("/api/submit", { repo: res!.app!.fullName });
      setAnswer({ ok: !!r.ok, text: r.message ?? r.error ?? "Something went wrong." });
    } catch {
      setAnswer({ ok: false, text: unreachable });
    }
  };

  return (
    <Scroll contentInsetAdjustmentBehavior="automatic" keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: t("Submit an app"), headerLargeTitle: false }} />
      <TextInput
        value={repo}
        onChangeText={setRepo}
        onSubmitEditing={check}
        placeholder="owner/repository"
        placeholderTextColor={c.text2}
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="GitHub repository"
        style={{ height: 56, borderRadius: 16, paddingHorizontal: 16, fontSize: 16, color: c.text, backgroundColor: c.surface2 }}
      />
      <ActionButton primary label="Check repository" onPress={check} />
      {busy && <Loading />}
      {res && !res.ok && <Text style={{ color: c.text, textAlign: "center" }}>{res.error}</Text>}
      {res?.ok && res.app && (
        <>
          <Card>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
              <AppIcon app={{ icon: res.app.icon ?? undefined, name: res.app.fullName, platform: res.app.platform ?? undefined }} size={56} />
              <View style={{ flex: 1 }}>
                <Text translate={false} style={{ color: c.text, fontSize: 17, fontWeight: "700" }}>{res.app.fullName}</Text>
                <View style={{ flexDirection: "row", flexWrap: "wrap", columnGap: 12, rowGap: 4, marginTop: 4 }}>
                  <Stat icon="star" label="Stars" value={compact(res.app.stars)} color={c.text2} />
                  <Stat icon="law" label="License" value={res.app.license || "no license"} color={c.text2} />
                  {res.version ? <Stat icon="tag" label="Version" value={res.version} color={c.text2} /> : null}
                </View>
              </View>
            </View>
            {res.listed && <Text style={{ color: c.success, marginTop: 12 }}>Already listed on GetFoss.</Text>}
            {!res.listed && res.eligible && <Text style={{ color: c.success, marginTop: 12 }}>Eligible. It will appear after the next daily refresh.</Text>}
            {res.platforms?.map((p) => <Text key={p.id} numberOfLines={1} style={{ color: c.text, marginTop: 8 }}>{p.label}: {p.file} ({bytes(p.size)})</Text>)}
            {res.checks?.map((x) => (
              <Text key={x.label} style={{ color: c.text, marginTop: 10 }}>
                <Text style={{ color: x.ok ? c.success : "#E5484D", fontWeight: "700" }}>{x.ok ? "✓ " : "✗ "}</Text>
                {x.label}
                <Text style={{ color: c.text2 }}> · {x.detail}</Text>
              </Text>
            ))}
          </Card>
          {!res.listed && !answer?.ok && <ActionButton label="Request listing" onPress={request} />}
          {answer && <Text style={{ color: answer.ok ? c.success : c.text, textAlign: "center" }}>{answer.text}</Text>}
          {!res.listed && <Text style={{ color: c.text2, textAlign: "center", fontSize: 13 }}>Doesn’t meet the automatic rules? Send it anyway: a person reviews every request.</Text>}
        </>
      )}
    </Scroll>
  );
}
