import { useT } from "@/lib/translate";
import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { NativeTabs } from "expo-router/native-tabs";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { Splash } from "@/components/Splash";
import { AdsSheet } from "@/components/AdsSheet";
import { WelcomeSheet } from "@/components/WelcomeSheet";
import "@/lib/settings"; // applies the saved light/dark choice at startup
import { initAds } from "@/lib/ads";
import { startCounting } from "@/lib/stats";
import { useTheme } from "@/lib/theme";

// open on Discover
export const unstable_settings = { anchor: "(discover)" };

export default function RootLayout() {
  const t = useT();
  const { c, dark } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  useEffect(startCounting, []);
  useEffect(() => {
    initAds();
  }, []);
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.bg, primary: c.accent, text: c.text } }}>
      <StatusBar style="auto" />
      {/* The system tab bar: Liquid Glass on iOS 26+, Material 3 navigation bar on Android. */}
      <NativeTabs tintColor={c.accent} minimizeBehavior="onScrollDown">
        <NativeTabs.Trigger name="(discover)">
          <NativeTabs.Trigger.Label>{t("Discover")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: "house", selected: "house.fill" }} md="home" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(categories)">
          <NativeTabs.Trigger.Label>{t("Categories")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: "square.grid.2x2", selected: "square.grid.2x2.fill" }} md="category" />
        </NativeTabs.Trigger>
        <NativeTabs.Trigger name="(search)" role="search">
          <NativeTabs.Trigger.Label>{t("Search")}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="magnifyingglass" md="search" />
        </NativeTabs.Trigger>
      </NativeTabs>
      <Splash />
      <WelcomeSheet />
      <AdsSheet />
    </ThemeProvider>
  );
}
