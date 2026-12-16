import { findLocale } from "@getfoss/shared/locales";
import Storage from "expo-sqlite/kv-store";
import { useSyncExternalStore } from "react";
import { getSettings, subscribeSettings } from "./settings";

// The app is written in English and translated on the phone with Google Translate's free endpoint (no key).
// It is not an official API: if it stops answering, texts simply stay in English.

export type Translate = (text: string) => string;

const STORED = 3000;
/** How many times a failed batch is asked again before it is left in English for the session. */
const MAX_RETRIES = 3;
let lang = "en";
let known = new Map<string, string>();
const waiting = new Set<string>();
/** asked for and not answered yet, or failed and not yet due for a retry: not asked again until the language changes */
const asked = new Set<string>();
/** how many times a text has failed, in the current language */
const retries = new Map<string, number>();
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

// text already in another script, and single tokens such as file names, addresses and versions
const FOREIGN = /[Ͱ-῿぀-퟿]/;
const TOKEN = /^\S*[A-Za-z0-9][./_@\\][A-Za-z0-9]\S*$/;

function translateLine(line: string): string {
  const text = line.trim();
  if (!text || text.length > 1500 || !/[A-Za-z]{2}/.test(text) || FOREIGN.test(text) || TOKEN.test(text)) return line;
  const hit = known.get(text);
  // keep the spaces around the text: a sentence is often split into several parts
  if (hit !== undefined) return line.replace(text, () => hit);
  if (!asked.has(text)) {
    asked.add(text);
    waiting.add(text);
    timer ??= setTimeout(send, 40);
  }
  return line;
}

/** A new function after every change, so that screens (and the React compiler) render again. */
const make = (): Translate => (text) => (lang === "en" ? text : text.split("\n").map(translateLine).join("\n"));
let current = make();

function changed() {
  current = make();
  listeners.forEach((f) => f());
}

async function send() {
  timer = undefined;
  const to = findLocale(lang);
  const from = lang;
  const texts: string[] = [];
  let size = 0;
  for (const t of waiting) {
    if (texts.length === 60 || size + t.length > 4000) break;
    texts.push(t);
    size += t.length;
  }
  texts.forEach((t) => waiting.delete(t));
  if (waiting.size) timer = setTimeout(send, 0);
  if (!to || !texts.length) return;
  try {
    const res = await fetch(`https://translate.googleapis.com/translate_a/t?client=gtx&sl=en&tl=${to.g ?? to.code}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: texts.map((t) => `q=${encodeURIComponent(t)}`).join("&"),
    });
    const out: unknown = await res.json();
    if (from !== lang) return;
    if (res.ok && Array.isArray(out) && out.length === texts.length) {
      texts.forEach((t, i) => {
        known.set(t, String(out[i]));
        retries.delete(t);
      });
      Storage.setItemSync(`tr:${lang}`, JSON.stringify([...known].slice(-STORED)));
      changed();
      return;
    }
  } catch {
    if (from !== lang) return;
  }
  retry(texts);
}

/**
 * A batch that failed, from a bad response or offline, is asked again a few
 * times with backoff before it is left in English for the session: one
 * request to a blocked or flaky host should not pin every string to English
 * until the language is changed.
 */
function retry(texts: string[]) {
  for (const text of texts) {
    const tries = (retries.get(text) ?? 0) + 1;
    retries.set(text, tries);
    if (tries > MAX_RETRIES) continue;
    const to = lang;
    setTimeout(() => {
      // still waiting on an answer for the same language: stays marked
      // `asked`, just queued again, so a second translateLine() call for
      // it in the meantime does not start a duplicate request.
      if (to !== lang || !asked.has(text)) return;
      waiting.add(text);
      timer ??= setTimeout(send, 40);
    }, 2 ** tries * 1000);
  }
}

function load() {
  if (getSettings().lang === lang) return;
  lang = getSettings().lang;
  waiting.clear();
  asked.clear();
  retries.clear();
  try {
    known = new Map(JSON.parse(Storage.getItemSync(`tr:${lang}`) ?? "[]"));
  } catch {
    known = new Map();
  }
  changed();
}
load();
subscribeSettings(load);

const subscribe = (f: () => void) => {
  listeners.add(f);
  return () => void listeners.delete(f);
};

/** For components. */
export const useT = () => useSyncExternalStore(subscribe, () => current);
/** For code outside React, such as alerts. */
export const t: Translate = (text) => current(text);
