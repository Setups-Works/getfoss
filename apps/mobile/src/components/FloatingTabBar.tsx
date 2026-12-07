import type { BottomTabBarProps } from "expo-router/js-tabs";

// Android only (see FloatingTabBar.android.tsx). iOS uses the system tab bar.
export const NAV_SPACE = 0;
export function FloatingTabBar(_: BottomTabBarProps) {
  return null;
}
