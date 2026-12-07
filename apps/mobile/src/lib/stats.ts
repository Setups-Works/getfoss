import Storage from "expo-sqlite/kv-store";
import { AppState, Platform } from "react-native";
import { API_URL } from "./api";
import { getSettings } from "./settings";
import { VERSION } from "./version";

// Anonymous counts for the maintainers: installs, days opened, downloads. No identifier is ever sent,
// and Settings can switch them off. Development builds stay quiet unless they use a local server.

async function send(body: { t: "install" | "open" } | { t: "dl"; url: string }): Promise<boolean> {
  if (getSettings().stats === "off" || (__DEV__ && !process.env.EXPO_PUBLIC_API_URL)) return false;
  try {
    const res = await fetch(`${API_URL}/api/v1/ping`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...body, v: VERSION, os: Platform.OS }) });
    return res.ok;
  } catch {
    return false; // offline: try again next time
  }
}

let busy = false;

async function countOpen() {
  if (busy) return;
  busy = true;
  if (!Storage.getItemSync("counted") && (await send({ t: "install" }))) Storage.setItemSync("counted", "1");
  const today = new Date().toISOString().slice(0, 10);
  if (Storage.getItemSync("openedOn") !== today && (await send({ t: "open" }))) Storage.setItemSync("openedOn", today);
  busy = false;
}

/** Counts this opening, and later returns to the app on a new day. Returns the cleanup. */
export function startCounting() {
  void countOpen();
  const sub = AppState.addEventListener("change", (state) => state === "active" && void countOpen());
  return () => sub.remove();
}

export const countDownload = (url: string) => {
  if (url.includes("/releases/download/")) void send({ t: "dl", url });
};
