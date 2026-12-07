import * as WebBrowser from "expo-web-browser";
import { Linking } from "react-native";
import { getSettings } from "./settings";

/** Opens a web page the way chosen in Settings: inside the app, or in the phone's browser. */
export const openLink = (url: string) => void (getSettings().links === "browser" ? Linking.openURL(url) : WebBrowser.openBrowserAsync(url));
