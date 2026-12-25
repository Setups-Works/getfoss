import { useFocusEffect } from "expo-router";
import { type ComponentRef, useCallback, useRef, useState } from "react";
import { Dimensions, type View } from "react-native";

const AHEAD = 0.5; // screens: time for the ad to arrive before its place is seen
const CHECK_MS = 200;

/**
 * Whether a view has come within half a screen of being seen. Once true it stays true.
 * It measures itself instead of listening to scrolling, so it works in any list or page, and also notices
 * content above it growing or closing up. It only looks while its screen is the one in front.
 */
export function useNear(active: boolean) {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [near, setNear] = useState(false);
  const watching = active && !near;
  useFocusEffect(
    useCallback(() => {
      if (!watching) return;
      let stopped = false;
      const check = () =>
        ref.current?.measureInWindow((_x, y, _width, height) => {
          const screen = Dimensions.get("window").height;
          // no height: not laid out yet
          if (!stopped && height > 0 && y < screen * (1 + AHEAD) && y + height > -screen * AHEAD) setNear(true);
        });
      const timer = setInterval(check, CHECK_MS);
      return () => {
        stopped = true;
        clearInterval(timer);
      };
    }, [watching]),
  );
  return { ref, near };
}
