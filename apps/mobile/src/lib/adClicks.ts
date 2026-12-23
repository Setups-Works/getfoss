// Too many ad taps from one phone are mistakes or abuse, and AdMob can close an account over them.
// So the phone stops showing ads for a day after 2 taps within a minute, or 3 within a day.

const MINUTE = 60 * 1000;
export const DAY = 24 * 60 * MINUTE;

/** The taps of the last day. Unreadable data, or times in the future (a changed clock), count as none. */
export function recentClicks(saved: string | null, now: number): number[] {
  try {
    const list: unknown = JSON.parse(saved ?? "[]");
    return Array.isArray(list) ? list.filter((t): t is number => typeof t === "number" && t <= now && now - t < DAY) : [];
  } catch {
    return [];
  }
}

export const tooMany = (clicks: number[], now: number) => clicks.length >= 3 || clicks.filter((t) => now - t < MINUTE).length >= 2;
