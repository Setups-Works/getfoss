/**
 * Languages the site can be read in. Pages are written in English and translated live in the browser
 * (components/Translator.tsx); the language is the first part of the URL: /ta/about, /en/about.
 */
import { LOCALES, findLocale } from "@getfoss/shared/locales";
export { LOCALES, findLocale };

/** "/ta/about" → "ta"; null when the path has no language part. */
export const localeIn = (path: string) => findLocale(path.split("/")[1])?.code ?? null;

/** "/ta/about" → "/about" */
export function stripLocale(path: string): string {
  const code = localeIn(path);
  return code ? path.slice(code.length + 1) || "/" : path;
}

/** Puts the language in front of a site path; other addresses come back unchanged. */
export function withLocale(href: string, code: string | null): string {
  if (!code || !href.startsWith("/") || href.startsWith("//") || localeIn(href.split(/[?#]/)[0])) return href;
  return `/${code}${href === "/" ? "" : href.startsWith("/?") ? href.slice(1) : href}`;
}

export const LANG_KEY = "lang";
