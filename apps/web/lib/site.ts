/** Fill these in before launch. Empty values are hidden from the UI. */
export const SITE = {
  name: "GetFoss",
  /** Public origin, no trailing slash. Set NEXT_PUBLIC_SITE_URL in production (used by sitemap, canonicals, schema). */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.NODE_ENV === "production" ? "https://getfoss.space" : "http://localhost:3000")).replace(/\/$/, ""),
  tagline: "Free and open-source apps for Android, iOS, Windows, macOS, Linux and the web",
  /** e.g. "https://github.com/your-org/getfoss": enables the "open an issue" links */
  repo: "https://github.com/Setups-Works/getfoss",
  /** public contact address */
  email: "nitheeraj1@gmail.com",
  updated: "25 December 2026",
  /** Products built by Setups Works / its maintainers: always in the sitemap, even before they meet the catalog's star bar. */
  products: ["Setups-Works/Naazhi", "nitheeshdr/AI-Expense-Tracker-App"],
};
