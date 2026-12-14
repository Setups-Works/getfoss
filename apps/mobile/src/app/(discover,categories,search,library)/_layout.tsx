import { useT } from "@/lib/translate";
import { Stack } from "expo-router";
import { Platform } from "react-native";
import { useTheme } from "@/lib/theme";

export const unstable_settings = {
  discover: { anchor: "index" },
  categories: { anchor: "categories" },
  search: { anchor: "search" },
  library: { anchor: "apps" },
};

// each tab's own first screen
const ROOTS = {
  "(discover)": { name: "index", title: "GetFoss" },
  "(categories)": { name: "categories", title: "Categories" },
  "(search)": { name: "search", title: "Search" },
  "(library)": { name: "apps", title: "Your apps" }, // shown by Android's bar only
};

export default function TabStack({ segment }: { segment: keyof typeof ROOTS }) {
  const t = useT();
  const { c } = useTheme();
  const root = ROOTS[segment];
  return (
    <Stack
      screenOptions={
        Platform.OS === "ios"
          ? // a transparent header lets content scroll under the system's Liquid Glass bar buttons
            { headerTransparent: true, headerLargeTitle: true, headerBackButtonDisplayMode: "minimal" }
          : { headerStyle: { backgroundColor: c.bg }, headerShadowVisible: false, headerTitleStyle: { fontSize: 24, fontWeight: "700" } }
      }
    >
      {/* Android's Home draws its own header (see (discover)/index) so the Settings button keeps its circle */}
      <Stack.Screen name={root.name} options={{ title: t(root.title), headerShown: !(Platform.OS === "android" && root.name === "index") }} />
      <Stack.Screen name="app/[owner]/[repo]" options={{ title: "", headerLargeTitle: false }} />
      <Stack.Screen name="developer/[login]" options={{ title: "", headerLargeTitle: false }} />
      <Stack.Screen name="settings" options={{ title: t("Settings"), headerLargeTitle: false }} />
      <Stack.Screen name="about" options={{ title: t("About"), headerLargeTitle: false }} />
      <Stack.Screen name="submit" options={{ title: t("Submit an app"), headerLargeTitle: false }} />
    </Stack>
  );
}
