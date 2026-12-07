import { ActivityIndicator, View } from "react-native";

export function Loading() {
  return <View style={{ padding: 40, alignItems: "center" }}><ActivityIndicator size="large" /></View>;
}
