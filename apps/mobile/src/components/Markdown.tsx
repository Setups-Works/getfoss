import { Text } from "@/components/Text";
import { Linking, Platform, View } from "react-native";
import { useTheme } from "@/lib/theme";

const mono = Platform.OS === "ios" ? "Menlo" : "monospace";
// bold, inline code, markdown links, bare links
const INLINE = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:[^)\s]+\)|https?:\/\/[^\s)<]+)/g;

/** A small renderer for release notes: headings, lists, code, links. Images and raw HTML are dropped. */
export function Markdown({ text }: { text: string }) {
  const { c } = useTheme();
  const clean = text.replace(/\r/g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/!\[[^\]]*\]\([^)]*\)/g, "").replace(/<\/?[a-z][^>]*>/gi, "");
  const link = (label: string, url: string, key: number) => (
    <Text key={key} style={{ color: c.accent }} onPress={() => Linking.openURL(url)}>{label}</Text>
  );
  const inline = (line: string) =>
    line.split(INLINE).map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) return <Text key={i} style={{ fontWeight: "700" }}>{part.slice(2, -2)}</Text>;
      if (part.startsWith("`") && part.endsWith("`") && part.length > 1) return <Text translate={false} key={i} style={{ fontFamily: mono, fontSize: 13 }}>{part.slice(1, -1)}</Text>;
      const named = /^\[([^\]]+)\]\((https?:[^)\s]+)\)$/.exec(part);
      if (named) return link(named[1], named[2], i);
      if (/^https?:\/\//.test(part)) return link(part.replace(/^https?:\/\/(github\.com\/)?/, ""), part, i);
      return part;
    });
  let code = false;
  return (
    <View style={{ gap: 6 }}>
      {clean.split("\n").map((raw, i) => {
        if (/^\s*```/.test(raw)) {
          code = !code;
          return null;
        }
        if (code) return <Text translate={false} key={i} selectable style={{ color: c.text, fontFamily: mono, fontSize: 12 }}>{raw}</Text>;
        const line = raw.trim();
        if (!line || /^[-*_]{3,}$/.test(line)) return null;
        const head = /^#{1,6}\s+(.*)$/.exec(line);
        if (head) return <Text key={i} style={{ color: c.text, fontSize: 16, fontWeight: "700", marginTop: 8 }}>{inline(head[1])}</Text>;
        const item = /^(?:[-*+]|\d+\.)\s+(.*)$/.exec(line);
        return (
          <Text key={i} style={{ color: c.text, fontSize: 15, lineHeight: 22, paddingLeft: item ? (raw.length - raw.trimStart().length) * 6 : 0 }}>
            {item ? "•  " : ""}
            {inline(item ? item[1] : line)}
          </Text>
        );
      })}
    </View>
  );
}
