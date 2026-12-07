import { ScrollView, type ScrollViewProps, View } from "react-native";
import { useNavScroll } from "@/lib/navbar";
import { NAV_SPACE } from "./FloatingTabBar";

export function Scroll({ onScroll, children, ...rest }: ScrollViewProps) {
  const handle = useNavScroll(onScroll);
  return (
    <ScrollView {...rest} onScroll={handle} scrollEventThrottle={32}>
      {children}
      {/* room to scroll clear of the floating bar */}
      <View style={{ height: NAV_SPACE }} />
    </ScrollView>
  );
}
