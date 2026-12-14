import { BRAND } from "./brand-paths";
import { OCTI } from "./octicon-paths";
import { FA } from "./fa-paths";

const P: Record<string, string> = {
  // thin line versions for the bottom bar, to match the Font Awesome outline icons beside them
  "line-search": "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.300-4.300",
  "line-menu": "M4 6h16M4 12h16M4 18h16",
  heart: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 0 0 0-7.8z",
  home: "M3 11 12 3l9 8M5 10v10h14V10",
  android: "M6 18V9h12v9a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM8 9a4 4 0 0 1 8 0M9 4 8 2M15 4l1-2M3 11v5M21 11v5",
  ios: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
  mobile: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2",
  windows: "M3 5.5 11 4v7H3zM13 3.7 21 2v9h-8zM3 13h8v7l-8-1.5zM13 13h8v9l-8-1.7z",
  macos: "M4 4h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8 20h8M12 16v4",
  linux: "M12 3c-2.5 0-3 2.5-3 5 0 2-2 3.5-2 6.5 0 3 2 5.5 5 5.5s5-2.500 5-5.500c0-3-2-4.500-2-6.500 0-2.500-.5-5-3-5zM10 9h.01M14 9h.01",
  web: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.300-4.300",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M4.900 4.900l1.400 1.400M17.700 17.700l1.400 1.400M2 12h2M20 12h2M4.900 19.100l1.400-1.400M17.700 6.300l1.400-1.400",
  moon: "M21 12.800A9 9 0 1 1 11.200 3a7 7 0 0 0 9.800 9.800z",
  globe: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20",
  close: "M18 6 6 18M6 6l12 12",
  grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  menu: "M4 7h16M4 12h16M4 17h10",
  share: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.600 13.500l6.800 4M15.400 6.500l-6.800 4",
  chevron: "m6 9 6 6 6-6",
  left: "M19 12H5M12 19l-7-7 7-7",
  right: "M5 12h14M12 5l7 7-7 7",
  up: "M12 19V5M5 12l7-7 7 7",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  star: "m12 3 2.800 5.700 6.200.900-4.500 4.400 1 6.200L12 17.300 6.500 20.200l1-6.200L3 9.600l6.200-.900z",
  fork: "M6 3v6a3 3 0 0 0 3 3h6a3 3 0 0 0 3-3V3M12 12v9",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM12 7v5l3 2",
  external: "M7 17 17 7M7 7h10v10",
  github: "M9 19c-4.300 1.400-4.300-2.500-6-3m12 5v-3.500c0-1 .1-1.400-.5-2 2.800-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.200 4.200 0 0 0-.1-3.200s-1.100-.3-3.500 1.300a11.900 11.900 0 0 0-6.200 0C6.500 2.800 5.400 3.100 5.400 3.100a4.200 4.200 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 9.500c0 4.600 2.700 5.700 5.500 6-.6.600-.6 1.200-.5 2V21",
  sparkle: "M12 3l1.900 5.100L19 10l-5.100 1.900L12 17l-1.900-5.100L5 10l5.100-1.900zM19 15l.8 2.200L22 18l-2.200.8L19 21l-.8-2.200L16 18l2.200-.8z",
  code: "m8 7-5 5 5 5M16 7l5 5-5 5M14 4l-4 16",
  terminal: "m4 17 6-5-6-5M12 19h8",
  play: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM10 8l6 4-6 4z",
  note: "M6 3h9l4 4v13a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM14 3v5h5M8 13h8M8 17h5",
  lock: "M6 11h12a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  wrench: "M14.700 6.300a4 4 0 0 0 5 5l-9.400 9.400a2.100 2.100 0 0 1-3-3zM14.700 6.300 17 4a4 4 0 0 1 3 3l-2.300 2.300",
  server: "M4 3h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM4 13h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1zM7 7h.01M7 17h.01",
  wifi: "M2 9a15 15 0 0 1 20 0M5 12.500a10 10 0 0 1 14 0M8.500 16a5 5 0 0 1 7 0M12 20h.01",
  chat: "M21 12a8 8 0 0 1-11.800 7L3 21l2-6.200A8 8 0 1 1 21 12z",
  image: "M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM9 10a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM21 15l-5-5L5 21",
  book: "M4 19.500A2.500 2.500 0 0 1 6.500 17H20V3H6.500A2.500 2.500 0 0 0 4 5.500zM4 19.500A2.500 2.500 0 0 0 6.500 22H20v-5",
  game: "M6 7h12a4 4 0 0 1 4 4v2a4 4 0 0 1-7 2.600L14 15h-4l-1 .6A4 4 0 0 1 2 13v-2a4 4 0 0 1 4-4zM7 10v3M5.500 11.500h3M15 11h.01M18 12h.01",
  box: "M21 8 12 3 3 8v8l9 5 9-5zM3 8l9 5 9-5M12 13v8",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",
  alert: "M10.300 3.900 1.800 18a2 2 0 0 0 1.700 3h17a2 2 0 0 0 1.700-3L13.700 3.900a2 2 0 0 0-3.400 0zM12 9v4M12 17h.01",
  help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.100 9a3 3 0 0 1 5.800 1c0 2-3 3-3 3M12 17h.01",
};

export function Icon({ n, size, filled }: { n: keyof typeof P | string; size?: number; filled?: boolean }) {
  if (FA[n]) {
    return (
      <svg className="i glyph" viewBox={FA[n].box} style={{ ...(size ? { width: size, height: size } : {}), fill: "currentColor", stroke: "none" }} aria-hidden="true">
        <path d={FA[n].d} />
      </svg>
    );
  }
  if (BRAND[n]) {
    // official platform logos are solid shapes, not outlines
    return (
      <svg className="i glyph" viewBox="0 0 24 24" style={{ ...(size ? { width: size, height: size } : {}), fill: "currentColor", stroke: "none" }} aria-hidden="true">
        <path d={BRAND[n]} />
      </svg>
    );
  }
  if (OCTI[n]) {
    // GitHub's own Octicons for UI glyphs (stars, forks, repos, followers, download, GitHub mark…)
    return (
      <svg className="i glyph" viewBox="0 0 16 16" style={{ ...(size ? { width: size, height: size } : {}), fill: "currentColor", stroke: "none" }} aria-hidden="true">
        <path d={OCTI[n]} fillRule="evenodd" />
      </svg>
    );
  }
  return (
    <svg
      className="i"
      viewBox="0 0 24 24"
      style={{ ...(size ? { width: size, height: size } : {}), ...(filled ? { fill: "currentColor" } : {}) }}
      aria-hidden="true"
    >
      <path d={P[n] ?? ""} />
    </svg>
  );
}
