import { useCallback, useRef, useSyncExternalStore } from "react";
import type { NativeScrollEvent, NativeSyntheticEvent } from "react-native";

// Whether Android's floating navigation bar is minimized. (iOS minimizes its tab bar by itself.)
let minimized = false;
const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

export function setMinimized(next: boolean) {
  if (next === minimized) return;
  minimized = next;
  listeners.forEach((f) => f());
}

export const useMinimized = () => useSyncExternalStore(subscribe, () => minimized);

/** An onScroll handler: scrolling down minimizes the bar, scrolling up brings it back. */
export function useNavScroll(then?: (e: NativeSyntheticEvent<NativeScrollEvent>) => void) {
  const last = useRef(0);
  return useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y;
      const moved = y - last.current;
      if (Math.abs(moved) > 12) {
        setMinimized(moved > 0 && y > 40);
        last.current = y;
      }
      then?.(e);
    },
    [then],
  );
}
