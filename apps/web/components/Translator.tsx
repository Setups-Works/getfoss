"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { findLocale, LANG_KEY, localeIn, withLocale } from "@/lib/i18n";

const ATTRS = ["placeholder", "aria-label", "title", "alt"];
/** text that must stay as written: code, names (translate="no"), ads */
const SKIP = "script,style,noscript,code,pre,kbd,textarea,svg,.adsbygoogle,[translate=no]";
const MAX_LENGTH = 1500;
const STORED = 3000;

/** Translates whatever the page shows, including what appears later (search results, pop-ups, "load more"). */
function translatePage(lang: string, rtl: boolean) {
  const store = `tr:${lang}`;
  let known = new Map<string, string>();
  try { known = new Map(JSON.parse(localStorage.getItem(store) ?? "[]")); } catch { /* start empty */ }

  // what was written last, so our own changes (and finished nodes) are not translated again
  const done = new WeakMap<Node, Map<string, string>>();
  const waiting = new Map<string, ((t: string) => void)[]>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let stopped = false;

  const queue = (node: Node, slot: string, value: string | null, write: (v: string) => void) => {
    const text = value?.replace(/\s+/g, " ").trim();
    if (!value || !text || text.length > MAX_LENGTH || !/\p{L}{2}/u.test(text) || done.get(node)?.get(slot) === value) return;
    const apply = (translated: string) => {
      // keep the spaces around the text: React splits one sentence into several nodes
      const out = (value.match(/^\s*/)?.[0] ?? "") + translated + (value.match(/\s*$/)?.[0] ?? "");
      (done.get(node) ?? done.set(node, new Map()).get(node)!).set(slot, out);
      write(out);
    };
    const hit = known.get(text);
    if (hit !== undefined) return apply(hit);
    waiting.set(text, [...(waiting.get(text) ?? []), apply]);
    timer ??= setTimeout(send, 40);
  };

  const textNode = (n: Text) => {
    const el = n.parentElement;
    if (!el || el.closest(SKIP)) return;
    if (rtl && el.tagName !== "OPTION") el.dir = "auto";
    queue(n, "text", n.nodeValue, (v) => { n.nodeValue = v; });
  };
  const attributes = (el: Element) => {
    if (el.closest("[translate=no],script,style")) return;
    for (const a of ATTRS) queue(el, a, el.getAttribute(a), (v) => el.setAttribute(a, v));
  };
  const scan = (root: Node) => {
    if (root.nodeType === Node.TEXT_NODE) return textNode(root as Text);
    if (!(root instanceof Element)) return;
    attributes(root);
    root.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(",")).forEach(attributes);
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) textNode(walk.currentNode as Text);
  };

  async function send() {
    timer = undefined;
    const texts: string[] = [];
    let size = 0;
    for (const t of waiting.keys()) {
      if (texts.length === 60 || size + t.length > 4000) break;
      texts.push(t);
      size += t.length;
    }
    const callbacks = texts.map((t) => waiting.get(t)!);
    texts.forEach((t) => waiting.delete(t));
    if (waiting.size) timer = setTimeout(send, 0);
    try {
      const res = await fetch("/api/translate", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ lang, texts }) });
      const { translations } = (await res.json()) as { translations?: string[] };
      if (stopped || !translations) return; // left in English
      texts.forEach((t, i) => { known.set(t, translations[i]); callbacks[i].forEach((f) => f(translations[i])); });
      try { localStorage.setItem(store, JSON.stringify([...known].slice(-STORED))); } catch { /* storage full or blocked */ }
    } catch { /* offline: left in English */ }
  }

  const observer = new MutationObserver((changes) => {
    for (const c of changes) {
      if (c.type === "characterData") textNode(c.target as Text);
      else if (c.type === "attributes") attributes(c.target as Element);
      else c.addedNodes.forEach(scan);
    }
  });
  observer.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  scan(document.documentElement);
  return () => { stopped = true; clearTimeout(timer); observer.disconnect(); };
}

export function Translator() {
  const path = usePathname();

  // every address carries the language: a plain one gets the visitor's saved choice
  useEffect(() => {
    if (localeIn(location.pathname)) return;
    let saved: string | null = null;
    try { saved = localStorage.getItem(LANG_KEY); } catch { /* English */ }
    const code = findLocale(saved)?.code ?? "en";
    history.replaceState(history.state, "", withLocale(location.pathname + location.search + location.hash, code));
  }, [path]);

  useEffect(() => {
    const locale = findLocale(localeIn(location.pathname));
    if (!locale) return;
    document.documentElement.lang = locale.g ?? locale.code;
    if (locale.code !== "en") return translatePage(locale.code, !!locale.rtl);
  }, [path]);

  return null;
}
