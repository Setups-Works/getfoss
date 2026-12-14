"use client";
import { LANG_KEY, LOCALES, stripLocale, withLocale } from "@/lib/i18n";
import { useLocale } from "@/lib/useLocale";

/** Opens the same page in another language. A full load, so every text is translated from English again. */
export function LanguagePicker() {
  const locale = useLocale() ?? "en";
  const change = (code: string) => {
    try { localStorage.setItem(LANG_KEY, code); } catch { /* the address still says which language */ }
    location.assign(withLocale(stripLocale(location.pathname) + location.search, code));
  };
  return (
    <select value={locale} onChange={(e) => change(e.target.value)} aria-label="Language" translate="no">
      {LOCALES.map((l) => <option key={l.code} value={l.code} lang={l.code}>{l.label}</option>)}
    </select>
  );
}
