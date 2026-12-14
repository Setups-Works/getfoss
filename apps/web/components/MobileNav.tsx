"use client";
import Link from "@/components/Link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "./Icon";
import { LanguagePicker } from "./LanguagePicker";
import { useBarePath, useLocale } from "@/lib/useLocale";
import { withLocale } from "@/lib/i18n";

export function MobileNav() {
  const path = useBarePath();
  const router = useRouter();
  const locale = useLocale();
  const [menu, setMenu] = useState(false);
  const [dark, setDark] = useState(false);

  useEffect(() => setMenu(false), [path]);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), [menu]);
  useEffect(() => {
    if (!menu) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    addEventListener("keydown", k);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { removeEventListener("keydown", k); document.body.style.overflow = prev; };
  }, [menu]);

  const toggleTheme = () => {
    const next = dark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    localStorage.setItem("theme", next);
    setDark(!dark);
  };

  const home = path === "/";
  const cats = path === "/categories" || path.startsWith("/platform/") || path.startsWith("/category/");
  const search = path === "/search";

  return (
    <>
      <nav className="mnav" aria-label="Main">
        <Link href="/" className={home ? "on" : ""}><Icon n="fa-house" /><span>Home</span></Link>
        <Link href="/categories" className={cats ? "on" : ""}><Icon n="fa-list" /><span>Categories</span></Link>
        <button type="button" className={search ? "on" : ""} onClick={() => router.push(withLocale("/search", locale))}><Icon n="line-search" /><span>Search</span></button>
        <button type="button" className={menu ? "on" : ""} onClick={() => setMenu(true)} aria-haspopup="dialog"><Icon n="line-menu" /><span>Menu</span></button>
      </nav>

      {menu && createPortal(
        <div className="modal-bg mmenu" onMouseDown={(e) => e.target === e.currentTarget && setMenu(false)}>
          <div className="modal" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="modal-h">
              <h2>Menu</h2>
              <button type="button" className="modal-x" onClick={() => setMenu(false)} aria-label="Close"><Icon n="close" /></button>
            </div>
            <div className="modal-b menu-list">
              <Link href="/get-app?download=1" className="get">Download GetFoss app <Icon n="download" size={18} /></Link>
              <Link href="/sponsor">Sponsor GetFoss <Icon n="heart" size={18} /></Link>
              <Link href="/command-line">Command-line tools</Link>
              <Link href="/agent-skills">AI agent skills</Link>
              <Link href="/about">About GetFoss</Link>
              <Link href="/submit">Submit an app</Link>
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              <Link href="/refund">Refund policy</Link>
              <Link href="/contact">Contact</Link>
              <a href="https://github.com" target="_blank" rel="noreferrer">GitHub <Icon n="external" size={18} /></a>
              <label className="menu-lang">
                Language
                <LanguagePicker />
              </label>
              <button type="button" onClick={toggleTheme}>
                {dark ? "Light mode" : "Dark mode"} <Icon n={dark ? "sun" : "moon"} size={20} />
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
