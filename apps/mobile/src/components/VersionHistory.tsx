import { Text } from "@/components/Text";
import type { ReleaseItem } from "@getfoss/shared/api";
import { ago, bytes } from "@getfoss/shared/format";
import { router } from "expo-router";
import { Platform } from "react-native";
import { useApi } from "@/lib/api";
import { useTheme } from "@/lib/theme";
import { Card, Item } from "./Card";

const MINE = Platform.OS === "android" ? "android" : "ios";

/** Recent releases on the app page, each with this phone's file one tap away. */
export function VersionHistory({ repo, onDownload }: { repo: string; onDownload: (url: string, sha256?: string) => void }) {
  const { c } = useTheme();
  const { data, error, retry } = useApi<ReleaseItem[]>(`/api/releases?repo=${encodeURIComponent(repo)}`);
  const note = { color: c.text2, fontSize: 14, paddingVertical: 8 };

  if (data && !data.length) return null; // the project publishes no releases
  const all = () => router.push({ pathname: "/versions", params: { repo } });

  return (
    <Card title="Version history">
      {!data && <Text style={note} onPress={error ? retry : undefined}>{error ? `${error} Tap to try again.` : "Loading versions…"}</Text>}
      {data?.slice(0, 5).map((r) => {
        const file = r.downloads.find((d) => d.platform === MINE);
        return (
          <Item
            key={r.tag}
            title={r.prerelease ? `${r.tag} (pre-release)` : r.tag}
            sub={ago(r.date)}
            icon="tag"
            rightIcon={file ? "download" : undefined}
            right={file ? bytes(file.size) : "Files ›"}
            onPress={file ? () => onDownload(file.url, file.sha256) : all}
          />
        );
      })}
      {data && <Text style={{ color: c.accent, fontSize: 15, fontWeight: "600", marginTop: 12 }} onPress={all}>All versions and notes</Text>}
    </Card>
  );
}
