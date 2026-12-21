import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { FloatingTabBar } from "@/components/FloatingTabBar";
import { Splash } from "@/components/Splash";
import { AdsSheet } from "@/components/AdsSheet";
import { WelcomeSheet } from "@/components/WelcomeSheet";
import "@/lib/settings"; // applies the saved light/dark choice at startup
import { initAds } from "@/lib/ads";
import { startCounting } from "@/lib/stats";
import { useTheme } from "@/lib/theme";
import { checkOnLaunch } from "@/lib/update";

// open on Discover
export const unstable_settings = { anchor: "(discover)" };

export default function RootLayout() {
  const { c, dark } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  useEffect(() => void checkOnLaunch(), []);
  useEffect(startCounting, []);
  useEffect(() => {
    initAds();
  }, []);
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
      <WelcomeSheet />
      <AdsSheet />
    </ThemeProvider>
  );
}
