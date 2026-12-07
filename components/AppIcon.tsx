"use client";
import { useState } from "react";
import { Icon } from "./Icon";

import { PLATFORM_BG as BG } from "@/lib/icon";

/** The app's own icon, or a platform-coloured placeholder (Android robot, etc.) when it has none. */
export function AppIcon({
  icon,
  name,
  platform,
  className = "ic",
}: {
  icon?: string;
  name: string;
  platform?: string;
  className?: string;
}) {
  const [bad, setBad] = useState(false);
  const [wide, setWide] = useState(false);
  if (icon && !bad) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        className={className}
        src={icon}
        alt=""
        loading="lazy"
        onError={() => setBad(true)}
        // banners/logo strips: fill the square and keep the left side, where the mark usually is
        onLoad={(e) => { const i = e.currentTarget; if (i.naturalWidth / i.naturalHeight > 1.5) setWide(true); }}
        style={wide ? { objectFit: "cover", objectPosition: "left center" } : undefined}
      />
    );
  }
  return (
    <span className={`${className} ph`} style={{ background: BG[platform ?? ""] ?? "linear-gradient(145deg,#8A93A3,#566174)" }} role="img" aria-label={name}>
      {platform && BG[platform] ? <Icon n={platform} /> : <b>{name.charAt(0).toUpperCase()}</b>}
    </span>
  );
}
