import { useT } from "@/lib/translate";
import { Text } from "@/components/Text";
import { Image } from "expo-image";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { SymbolView } from "expo-symbols";
import { useEffect, useRef, useState } from "react";
import { Dimensions, Keyboard, Pressable, StyleSheet, TextInput, type TextInputInstance, useWindowDimensions, View } from "react-native";
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { initialWindowMetrics, useSafeAreaInsets } from "react-native-safe-area-context";
import { useInstalls } from "@/lib/installs";
import { setMinimized, useMinimized } from "@/lib/navbar";
import { setQuery, useQuery } from "@/lib/search";
import { useTheme } from "@/lib/theme";

export const NAV_SPACE = 96;

const HEIGHT = 64;
const INSET = 6;
const EDGE = 16;
const GAP = 12;
const SEARCH = 56;
const PILL = HEIGHT - 8; // the highlight behind the current tab
const MAX_TAB = 96;

const ITEMS: Record<string, { label: string; icon: number }> = {
  "(discover)": { label: "Discover", icon: require("../../assets/nav/home.svg") },
  "(categories)": { label: "Categories", icon: require("../../assets/nav/categories.svg") },
  "(library)": { label: "Your apps", icon: require("../../assets/nav/library.svg") },
};
const SEARCH_ICON: number = require("../../assets/nav/search.svg");

const Icon = ({ source, size = 24, color }: { source: number; size?: number; color: string }) => (
  <Image source={source} style={{ width: size, height: size }} tintColor={color} />
);
const NAMES = Object.keys(ITEMS);

const morph = { duration: 300 };

const glassFor = (dark: boolean) => ({
  backgroundColor: dark ? "rgba(34,36,40,0.92)" : "rgba(255,255,255,0.92)",
  borderColor: dark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.07)",
});

/** While searching, the bar becomes a way back and a search field that rides above the keyboard, as on iOS. */
function SearchDock({ home, onHome }: { home: string; onHome: () => void }) {
  const t = useT();
  const { c, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const query = useQuery();
  const input = useRef<TextInputInstance>(null);
  const [keyboard, setKeyboard] = useState(0); // its height, 0 while hidden
  const [height, setHeight] = useState(0); // of the area the bar floats in

  useEffect(() => {
    const shown = Keyboard.addListener("keyboardDidShow", (e) => setKeyboard(e.endCoordinates.height));
    const hidden = Keyboard.addListener("keyboardDidHide", () => setKeyboard(0));
    // open the keyboard for a new search (not when coming back to results); focus needs the field on screen first
    const timer = query ? undefined : setTimeout(() => input.current?.focus(), 150);
    return () => {
      shown.remove();
      hidden.remove();
      clearTimeout(timer);
    };
    // only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const glass = glassFor(dark);
  // The keyboard covers the window on some phones and shrinks it on others (Expo Go too), so lift the bar
  // only by the part that is really covered. The keyboard's height leaves out the system bar below it.
  const keyboardTop = Dimensions.get("screen").height - keyboard - (initialWindowMetrics?.insets.bottom ?? 0);
  const lift = keyboard ? Math.max(0, height - keyboardTop) : insets.bottom;
  return (
    <>
      <View pointerEvents="none" style={StyleSheet.absoluteFill} onLayout={(e) => setHeight(e.nativeEvent.layout.height)} />
      <View style={[styles.wrap, styles.dock, { bottom: lift + 8 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Back to ${ITEMS[home].label}`}
          onPress={() => {
            Keyboard.dismiss();
            onHome();
          }}
          style={[styles.search, glass]}
        >
          <Icon source={ITEMS[home].icon} size={26} color={c.text} />
        </Pressable>
        <Pressable accessible={false} onPress={() => input.current?.focus()} style={[styles.field, glass]}>
          <Icon source={SEARCH_ICON} size={22} color={c.text2} />
          <TextInput
            ref={input}
            value={query}
            onChangeText={setQuery}
            placeholder={t("Search apps, repos…")}
            placeholderTextColor={c.text2}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={[styles.input, { color: c.text }]}
          />
          {query !== "" && (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear search" hitSlop={12} onPress={() => setQuery("")}>
              <SymbolView name={{ android: "close" }} size={20} tintColor={c.text2} />
            </Pressable>
          )}
        </Pressable>
      </View>
    </>
  );
}

export function FloatingTabBar(props: BottomTabBarProps) {
  const { state, navigateToTab } = props;
  const route = state.routes[state.index];
  const searching = route.name === "(search)";
  // the tab to go back to from search
  const [home, setHome] = useState("(discover)");
  if (!searching && route.name !== home) setHome(route.name);

  // a page opened from the results gets the ordinary bar
  const pushed = (route as { state?: { index?: number } }).state?.index; // set at run time, missing from the type
  if (searching && !pushed) {
    return <SearchDock home={home} onHome={() => navigateToTab(state.routes.find((r) => r.name === home)!.key)} />;
  }
  return <Bar {...props} />;
}

/**
 * A floating glass tab bar in the style of SimpMusic's: a capsule of tabs (the current one highlighted,
 * in the accent colour), Search split off into its own circle, and the whole bar folding into one circle
 * on scroll.
 */
function Bar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const { c, dark } = useTheme();
  const insets = useSafeAreaInsets();
  const { width: screen } = useWindowDimensions();
  const minimized = useMinimized();
  // downloads that are running or waiting to be installed
  const waiting = Object.values(useInstalls()).filter((i) => i.phase === "downloading" || i.phase === "ready").length;

  const current = state.routes[state.index].name;
  const searching = current === "(search)";
  // the tab shown in the folded circle (Discover while searching)
  const selected = Math.max(0, NAMES.indexOf(current));

  const tab = Math.min(MAX_TAB, (screen - EDGE * 2 - GAP - SEARCH - INSET * 2) / NAMES.length);
  const capsule = tab * NAMES.length + INSET * 2;
  const start = (screen - capsule - GAP - SEARCH) / 2; // capsule + search, centred

  const go = (name: string) => {
    const route = state.routes.find((r) => r.name === name)!;
    const event = emitter.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
    if (!event.defaultPrevented && name !== current) navigateToTab(route.key);
  };

  const open = useSharedValue(1); // 0 = folded circle
  const position = useSharedValue(selected); // the tab the highlight is behind

  useEffect(() => {
    position.value = withTiming(selected, { duration: 220 });
  }, [position, selected]);

  useEffect(() => {
    open.value = withTiming(minimized ? 0 : 1, morph);
  }, [open, minimized]);

  const capsuleStyle = useAnimatedStyle(() => ({
    width: HEIGHT + (capsule - HEIGHT) * open.value,
    transform: [{ translateX: EDGE + (start - EDGE) * open.value }],
  }));
  const tabsStyle = useAnimatedStyle(() => ({ opacity: open.value }));
  const searchStyle = useAnimatedStyle(() => {
    const shown = Math.max(0, (open.value - 0.5) * 2);
    return { opacity: shown, transform: [{ scale: 0.8 + 0.2 * shown }] };
  });
  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: INSET + position.value * tab }] }));

  const glass = glassFor(dark);
  const folded = ITEMS[NAMES[selected]];

  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom: insets.bottom + 8 }]}>
      <Animated.View style={[styles.capsule, glass, capsuleStyle]}>
        <Animated.View pointerEvents={minimized ? "none" : "auto"} style={[styles.row, { width: capsule }, tabsStyle]}>
          {!searching && (
            <Animated.View
              pointerEvents="none"
              style={[styles.pill, { width: tab, backgroundColor: dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.08)" }, pillStyle]}
            />
          )}
          {NAMES.map((name) => {
            const on = name === current;
            const tint = on ? c.accent : c.text;
            return (
              <Pressable
                key={name}
                accessibilityRole="tab"
                accessibilityLabel={ITEMS[name].label}
                accessibilityState={{ selected: on }}
                onPress={() => go(name)}
                style={[styles.tab, { width: tab }]}
              >
                <View>
                  <Icon source={ITEMS[name].icon} color={tint} />
                  {name === "(library)" && waiting > 0 && <Text style={[styles.badge, { backgroundColor: c.accent }]}>{waiting}</Text>}
                </View>
                <Text numberOfLines={1} style={[styles.label, { color: tint }]}>{ITEMS[name].label}</Text>
              </Pressable>
            );
          })}
        </Animated.View>
        {minimized && (
          <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.folded}>
            <Pressable accessibilityRole="button" accessibilityLabel="Show navigation" onPress={() => setMinimized(false)} style={styles.folded}>
              <Icon source={searching ? SEARCH_ICON : folded.icon} size={26} color={c.accent} />
            </Pressable>
          </Animated.View>
        )}
      </Animated.View>
      <Animated.View pointerEvents={minimized ? "none" : "auto"} style={[styles.searchSlot, { left: start + capsule + GAP }, searchStyle]}>
        <Pressable
          accessibilityRole="tab"
          accessibilityLabel="Search"
          accessibilityState={{ selected: searching }}
          onPress={() => go("(search)")}
          style={[styles.search, glass]}
        >
          <Icon source={SEARCH_ICON} size={26} color={searching ? c.accent : c.text} />
        </Pressable>
      </Animated.View>
    </View>
  );
}

const shadow = { borderWidth: 1, boxShadow: "0 8px 24px rgba(0,0,0,0.18)" };

const styles = StyleSheet.create({
  wrap: { position: "absolute", left: 0, right: 0, height: HEIGHT },
  capsule: { position: "absolute", left: 0, top: 0, height: HEIGHT, borderRadius: HEIGHT / 2, ...shadow },
  row: { position: "absolute", left: -1, top: -1, height: HEIGHT, flexDirection: "row", paddingHorizontal: INSET },
  pill: { position: "absolute", left: 0, top: (HEIGHT - PILL) / 2, height: PILL, borderRadius: PILL / 2 },
  tab: { height: HEIGHT, alignItems: "center", justifyContent: "center", gap: 2 },
  label: { fontSize: 11, fontWeight: "600" },
  badge: { position: "absolute", top: -4, right: -10, minWidth: 16, height: 16, borderRadius: 8, overflow: "hidden", color: "#fff", fontSize: 10, fontWeight: "700", lineHeight: 16, textAlign: "center" },
  folded: { position: "absolute", left: 0, top: 0, right: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
  dock: { flexDirection: "row", alignItems: "center", gap: GAP, paddingHorizontal: EDGE },
  field: { flex: 1, height: SEARCH, borderRadius: SEARCH / 2, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 18, ...shadow },
  input: { flex: 1, fontSize: 16, padding: 0 },
  searchSlot: { position: "absolute", top: (HEIGHT - SEARCH) / 2 },
  search: { width: SEARCH, height: SEARCH, borderRadius: SEARCH / 2, alignItems: "center", justifyContent: "center", ...shadow },
});
