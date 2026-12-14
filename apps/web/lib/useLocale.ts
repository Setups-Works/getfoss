"use client";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { localeIn, stripLocale } from "./i18n";

/** The language in the address bar. Null on the server and on first render, so hydration matches. */
export function useLocale() {
  const path = usePathname();
  const [locale, setLocale] = useState<string | null>(null);
  useEffect(() => setLocale(localeIn(location.pathname)), [path]);
  return locale;
}

/** The pathname without its language part, for "which page is this" checks. */
export const useBarePath = () => stripLocale(usePathname());
