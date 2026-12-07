import { colors } from "@getfoss/shared/theme";
import { useColorScheme } from "react-native";
import { ACCENTS, useSettings } from "./settings";

export function useTheme() {
  const dark = useColorScheme() === "dark";
  const { accent } = useSettings();
  const base = dark ? colors.dark : colors.light;
  // the website's blue unless another accent was picked in Settings
  const picked = ACCENTS[accent];
  return { dark, c: picked ? { ...base, accent: dark ? picked.dark : picked.light } : base };
}
