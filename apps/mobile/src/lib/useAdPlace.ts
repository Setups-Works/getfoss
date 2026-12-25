import { type ComponentRef, useEffect, useEffectEvent, useRef, useState } from "react";
import { Dimensions, type View } from "react-native";
import { useAds } from "./ads";

/**
 * Whether a place for an ad is open. One that got no ad closes up, and may open again when the user comes back to the
 * app, but only below the visible part of the page: opening in or above it would move what a finger is about to tap,
 * and AdMob counts taps on ads made by mistake as invalid. While closed, render an empty view with `ref` to mark the place.
 */
export function useAdPlace() {
  const { ready, round } = useAds();
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [open, setOpen] = useState(ready);
  const [missed, setMissed] = useState(false);

  const decide = useEffectEvent(() => {
    if (!ready) return setOpen(false);
    if (open) return;
    if (round === 0 && !missed) return setOpen(true); // the app has just started
    ref.current?.measureInWindow((_x, y) => {
      if (y >= Dimensions.get("window").height) setOpen(true);
    });
  });
  useEffect(() => decide(), [ready, round]);

  return {
    open: ready && open,
    ref,
    close: () => {
      setMissed(true);
      setOpen(false);
    },
  };
}
