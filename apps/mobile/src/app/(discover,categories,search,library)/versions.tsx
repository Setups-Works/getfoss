import { useT } from "@/lib/translate";
import { Text } from "@/components/Text";
import type { ReleaseItem } from "@getfoss/shared/api";
import { ago, bytes } from "@getfoss/shared/format";
import { Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";

import { Scroll } from "@/components/Scroll";
import { Card, Item } from "@/components/Card";
import { Loading } from "@/components/Loading";
import { Markdown } from "@/components/Markdown";
import { Message } from "@/components/Message";
import { useApi } from "@/lib/api";
import { download } from "@/lib/installs";
import { useTheme } from "@/lib/theme";

/** Every recent release with its notes and files. */
export default function Versions() {
  const t = useT();
  const { repo } = useLocalSearchParams<{ repo: string }>();
  const { c } = useTheme();
  const { data, error, retry } = useApi<ReleaseItem[]>(`/api/releases?repo=${encodeURIComponent(repo)}`);
  const [open, setOpen] = useState<string>();
  const shown = open ?? data?.[0]?.tag;
  const [owner, name] = repo.split("/");
  const get = (url: string, sha256?: string) => download({ owner, name }, url, sha256);
  return (
    <Scroll contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: t("Versions") }} />
      {!data && (error ? <Message text={error} onRetry={retry} /> : <Loading />)}
      {data?.length === 0 && <Message text="This project has no releases." />}
      {data?.map((r) => (
        <Card key={r.tag}>
          <Text accessibilityRole="button" onPress={() => setOpen(shown === r.tag ? "" : r.tag)} style={{ color: c.text, fontSize: 18, fontWeight: "700" }}>
            {r.tag}
            {r.prerelease ? "  · pre-release" : ""}
          </Text>
          <Text style={{ color: c.text2, fontSize: 13, marginTop: 4 }} onPress={() => setOpen(shown === r.tag ? "" : r.tag)}>
            {ago(r.date)} · {r.downloads.length + r.other.length} files · {shown === r.tag ? "Hide" : "Show"}
          </Text>
          {shown === r.tag && (
            <>
              {r.notes ? <Markdown text={r.notes} /> : null}
              {r.downloads.map((d) => <Item key={d.name} title={d.label} sub={d.name} right={bytes(d.size)} onPress={() => get(d.url, d.sha256)} />)}
              {r.other.map((f) => <Item key={f.name} title={f.name} right={bytes(f.size)} onPress={() => get(f.url, f.sha256)} />)}
            </>
          )}
        </Card>
      ))}
    </Scroll>
  );
}
