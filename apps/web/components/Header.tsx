"use client";
import Link from "@/components/Link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { LogoMark } from "./Sidebar";
import { compact } from "@/lib/format";
import { AppIcon } from "./AppIcon";
import { LanguagePicker } from "./LanguagePicker";
import { useBarePath, useLocale } from "@/lib/useLocale";
import { withLocale } from "@/lib/i18n";

interface Hit { owner: string; name: string; icon: string | null; platform: string | null; stars: number; desc: string; version: string | null }

export function Header({ repo }: { repo?: string }) {
  const [stars, setStars] = useState<number | null>(null);
  useEffect(() => { fetch("/api/stars").then((r) => r.json()).then((j) => typeof j.stars === "number" && setStars(j.stars)).catch(() => {}); }, []);
  const router = useRouter();
  const path = useBarePath();
  const locale = useLocale();
  const [dark, setDark] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const box = useRef<HTMLFormElement>(null);

  // theme + ⌘K
  useEffect(() => {
    setDark(document.documentElement.dataset.theme === "dark");
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
        input.current?.select();
      }
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, []);

  // keep the box in sync with the URL (shows the current query on /search)
  useEffect(() => {
    const cur = path === "/search" ? new URLSearchParams(location.search).get("q") ?? "" : "";
    setQ(cur);
    setOpen(false);
    // opened from the phone bottom bar with no query: jump straight into typing
    if (path === "/search" && !cur && matchMedia("(max-width:760px)").matches) input.current?.focus();
  }, [path]);

  // live suggestions
  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) { setHits([]); return; }
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/suggest?q=${encodeURIComponent(term)}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((h: Hit[]) => { setHits(h); setActive(-1); })
        .catch(() => {});
    }, 150);
    return () => { clearTimeout(t); ctl.abort(); };
  }, [q]);

  // close on outside click
  useEffect(() => {
    const f = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", f);
    return () => document.removeEventListener("mousedown", f);
  }, []);

  const toggle = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setDark(!dark);
  };

  const go = (h: Hit) => { setOpen(false); input.current?.blur(); router.push(withLocale(`/app/${h.owner}/${h.name}`, locale)); };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" && hits.length) { e.preventDefault(); setOpen(true); setActive((a) => (a + 1) % hits.length); }
    else if (e.key === "ArrowUp" && hits.length) { e.preventDefault(); setActive((a) => (a <= 0 ? hits.length - 1 : a - 1)); }
    else if (e.key === "Escape") { setOpen(false); input.current?.blur(); }
    else if (e.key === "Enter" && open && active >= 0 && hits[active]) { e.preventDefault(); go(hits[active]); }
  };

  const showList = open && q.trim().length >= 2;

  return (
    <header className="top">
      <Link className="hbrand" href="/" aria-label="GetFoss home"><LogoMark size={32} /></Link>
      <form
        ref={box}
        className="search"
        action={withLocale("/search", locale)}
        role="search"
        onSubmit={() => setOpen(false)}
      >
        <Icon n="search" />
        <input
          ref={input}
          name="q"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKey}
          placeholder="Search open-source apps"
          aria-label="Search"
          aria-expanded={showList}
          aria-controls="suggest"
          autoComplete="off"
          enterKeyHint="search"
          spellCheck={false}
        />
        {q && (
          <button type="button" className="clear" aria-label="Clear search" onClick={() => { setQ(""); setHits([]); input.current?.focus(); }}>
            <Icon n="close" size={18} />
          </button>
        )}
        <span className="kbd">⌘ K</span>

        {showList && (
          <ul id="suggest" className="suggest" role="listbox">
            {hits.map((h, i) => (
              <li key={h.owner + h.name} role="option" aria-selected={i === active}>
                <button type="button" className={i === active ? "on" : ""} onMouseEnter={() => setActive(i)} onClick={() => go(h)}>
                  <AppIcon icon={h.icon ?? undefined} name={h.name} platform={h.platform ?? undefined} className="sg-ic" />
                  <span className="sg-t"><b translate="no">{h.name}</b><span>{h.desc || h.owner}</span></span>
                  <small>★ {compact(h.stars)}</small>
                </button>
              </li>
            ))}
            <li>
              <button type="submit" className="all">
                <Icon n="search" size={18} /> Search all for “{q.trim()}”
              </button>
            </li>
          </ul>
        )}
      </form>
      <button className="hbtn" onClick={toggle} aria-label="Toggle dark mode"><Icon n={dark ? "moon" : "sun"} /></button>
      <label className="hlang" title="Language">
        <Icon n="web" />
        <LanguagePicker />
      </label>
      <Link className="hheart" href="/sponsor" aria-label="Sponsor GetFoss" title="Sponsor GetFoss"><Icon n="heart" /></Link>
      {repo && (
        <a className="gh-star" href={repo} target="_blank" rel="noreferrer" aria-label={`Star GetFoss on GitHub${stars != null ? ` (${stars} stars)` : ""}`}>
          <Icon n="github" size={20} />
          <span className="t">Star</span>
          {stars != null && <b><Icon n="star" size={14} />{compact(stars)}</b>}
        </a>
      )}
    </header>
  );
}
