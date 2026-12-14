/** Design tokens. Mirrors the :root and [data-theme=dark] variables in apps/web/app/globals.css: change both together. */
export const colors = {
  light: { bg: "#FFFFFF", surface: "#EDF1F6", surface2: "#DEE5ED", surface3: "#D4DCE6", text: "#000000", text2: "rgba(0,0,0,0.5)", accent: "#0C85FF", success: "#00B300", danger: "#D93025", warning: "#B7791F", pink: "#C2185B" },
  dark: { bg: "#111214", surface: "#1C1E22", surface2: "#272A30", surface3: "#30343B", text: "rgba(255,255,255,0.95)", text2: "rgba(255,255,255,0.55)", accent: "#3D9BFF", success: "#1FC71F", danger: "#F2554A", warning: "#E5A00D", pink: "#E0457B" },
};
export type Colors = typeof colors.light;
export const radius = { card: 16, button: 12 };
