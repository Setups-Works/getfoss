/** Sponsor amounts, shared by the page and the order API. INR is for payments from India, the rest for international cards. */
export const CURRENCIES = {
  INR: { symbol: "₹", label: "India", presets: [100, 500, 1000, 2500], min: 10, max: 500_000 },
  USD: { symbol: "$", label: "US dollar", presets: [3, 5, 10, 25], min: 1, max: 5_000 },
  EUR: { symbol: "€", label: "Euro", presets: [3, 5, 10, 25], min: 1, max: 5_000 },
  GBP: { symbol: "£", label: "Pound", presets: [3, 5, 10, 25], min: 1, max: 5_000 },
} as const;

export type Currency = keyof typeof CURRENCIES;

export const isCurrency = (c: unknown): c is Currency => typeof c === "string" && Object.hasOwn(CURRENCIES, c);
