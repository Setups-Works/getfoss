import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { StatusBar } from "expo-status-bar";
import { FloatingTabBar } from "@/components/FloatingTabBar";
import { Splash } from "@/components/Splash";
import "@/lib/settings"; // applies the saved light/dark choice at startup
import { useTheme } from "@/lib/theme";

// open on Discover
export const unstable_settings = { anchor: "(discover)" };

export default function RootLayout() {
  const { c, dark } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.bg, primary: c.accent, text: c.text } }}>
      <StatusBar style={dark ? "light" : "dark"} />
      <Tabs backBehavior="initialRoute" tabBar={(props) => <FloatingTabBar {...props} />} screenOptions={{ headerShown: false }}>
        <Tabs.Screen name="(discover)" />
        <Tabs.Screen name="(categories)" />
        <Tabs.Screen name="(library)" />
        <Tabs.Screen name="(search)" />
      </Tabs>
      <Splash />
    </ThemeProvider>
  );
}
