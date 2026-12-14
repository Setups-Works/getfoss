/**
 * Languages the website and the app can be read in, translated live with Google Translate.
 * Most widely spoken first. `code` is the website's URL part, `g` Google Translate's name for it when that differs.
 */
export const LOCALES: { code: string; label: string; g?: string; rtl?: true }[] = [
  { code: "en", label: "English" },
  { code: "zh-cn", label: "简体中文", g: "zh-CN" },
  { code: "zh-tw", label: "繁體中文", g: "zh-TW" },
  { code: "hi", label: "हिन्दी" },
  { code: "es", label: "Español" },
  { code: "ar", label: "العربية", rtl: true },
  { code: "fr", label: "Français" },
  { code: "bn", label: "বাংলা" },
  { code: "pt", label: "Português" },
  { code: "ru", label: "Русский" },
  { code: "ur", label: "اردو", rtl: true },
  { code: "id", label: "Bahasa Indonesia" },
  { code: "de", label: "Deutsch" },
  { code: "ja", label: "日本語" },
  { code: "mr", label: "मराठी" },
  { code: "te", label: "తెలుగు" },
  { code: "tr", label: "Türkçe" },
  { code: "ta", label: "தமிழ்" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "ko", label: "한국어" },
];

export const findLocale = (code: string | null | undefined) => LOCALES.find((l) => l.code === code);

