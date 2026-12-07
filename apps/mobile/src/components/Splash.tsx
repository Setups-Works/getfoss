import * as SplashScreen from "expo-splash-screen";
import { useState } from "react";
import { StyleSheet } from "react-native";
import Animated, { FadeOut, ZoomIn } from "react-native-reanimated";
import { useTheme } from "@/lib/theme";

// hold the system splash until the same picture is on screen in React
SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * Carries the system splash into the app and fades it away. Expo Go shows its own splash,
 * so this is also the only splash you see while developing there.
 */
export function Splash() {
  const { c } = useTheme();
  const [done, setDone] = useState(false);
  if (done) return null;

  const shown = () => {
    SplashScreen.hideAsync().catch(() => {});
    setTimeout(() => setDone(true), 900);
  };

  return (
    <Animated.View exiting={FadeOut.duration(250)} style={[StyleSheet.absoluteFill, styles.fill, { backgroundColor: c.bg }]}>
      <Animated.Image entering={ZoomIn.duration(350)} source={require("../../assets/images/splash-icon.png")} style={styles.mark} onLoadEnd={shown} />
      <Animated.Text style={[styles.name, { color: c.text }]}>GetFoss</Animated.Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  fill: { alignItems: "center", justifyContent: "center", zIndex: 10 },
  mark: { width: 120, height: 120 },
  // placed under the mark without moving it off the centre, where the system splash drew it
  name: { position: "absolute", top: "50%", marginTop: 76, fontSize: 28, fontWeight: "800" },
});
