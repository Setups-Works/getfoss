import { useT } from "@/lib/translate";
import { Text } from "@/components/Text";
import { adsAllowedFor } from "@getfoss/shared/ads";
import type { DeveloperResponse } from "@getfoss/shared/api";
import { compact } from "@getfoss/shared/format";
import { Image } from "expo-image";
import { Stack, useLocalSearchParams } from "expo-router";
import { View } from "react-native";
import { Scroll } from "@/components/Scroll";
import { ActionButton } from "@/components/ActionButton";
import { Card } from "@/components/Card";
import { Stat } from "@/components/Icon";
import { Loading } from "@/components/Loading";
import { Message } from "@/components/Message";
import { NativeAdCard } from "@/components/NativeAdCard";
import { WrapGrid } from "@/components/WrapGrid";
import { useApi } from "@/lib/api";
import { openLink } from "@/lib/links";
import { useTheme } from "@/lib/theme";

export default function Developer() {
  const t = useT();
  const { login } = useLocalSearchParams<{ login: string }>();
  const { c } = useTheme();
  const { data, error, retry } = useApi<DeveloperResponse>(`/api/v1/developers/${encodeURIComponent(login)}`);
  const d = data?.developer;
  const heading = { color: c.text, fontSize: 20, fontWeight: "700" as const };
  return (
    <Scroll contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: "" }} />
      {!data && (error ? <Message text={error} onRetry={retry} /> : <Loading />)}
      {data && d && (
        <>
          <Card>
            <View style={{ gap: 10 }}>
              <Image source={d.avatar} style={{ width: 88, height: 88, borderRadius: 44 }} />
              <Text translate={false} style={{ color: c.text, fontSize: 28, fontWeight: "700" }}>{d.name || d.login}</Text>
              <Text translate={false} style={{ color: c.text2, fontSize: 14 }}>@{d.login} · {t(d.type === "Organization" ? "Organization" : "Developer")}</Text>
              {d.bio ? <Text style={{ color: c.text, fontSize: 16, lineHeight: 23 }}>{d.bio}</Text> : null}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
                <Stat icon="repo" value={`${compact(d.publicRepos)} repos`} color={c.text2} />
                {d.followers > 0 && <Stat icon="people" value={`${compact(d.followers)} followers`} color={c.text2} />}
              </View>
            </View>
          </Card>
          <ActionButton primary label="GitHub profile" onPress={() => openLink(d.url)} />
          {d.blog ? <ActionButton label="Website" onPress={() => openLink(/^https?:/i.test(d.blog) ? d.blog : `https://${d.blog}`)} /> : null}
          {data.apps.length > 0 && (
            <>
              <Text style={heading}>Apps on GetFoss</Text>
              <WrapGrid apps={data.apps} />
              {data.repos.length > 0 && adsAllowedFor([d.login, d.name, d.bio, ...data.apps.map((a) => a.name)].join(" ")) && <NativeAdCard />}
            </>
          )}
          <Text style={heading}>{data.apps.length ? "More repositories" : "Repositories"}</Text>
          {data.repos.length ? <WrapGrid apps={data.repos} /> : <Message text="No public open-source repositories found." />}
        </>
      )}
    </Scroll>
  );
}
