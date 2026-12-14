"use client";
import Link from "@/components/Link";
import { useBarePath } from "@/lib/useLocale";
import { useState } from "react";
import { Icon } from "./Icon";

export const LogoMark = ({ size = 36 }: { size?: number }) => (
  <svg className="i" viewBox="0 0 24 24" style={{ width: size, height: size, strokeWidth: 2.2, color: "var(--accent)" }}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <path d="M8 9.5h8M8 14.5h5" />
  </svg>
);

const ITEMS = [
  { href: "/platform/android", icon: "android", label: "Android", rail: true },
  { href: "/platform/ios", icon: "ios", label: "iOS", rail: true },
  { href: "/platform/windows", icon: "windows", label: "Windows" },
  { href: "/platform/macos", icon: "macos", label: "macOS" },
  { href: "/platform/linux", icon: "linux", label: "Linux" },
  { href: "/platform/web", icon: "web", label: "Web" },
  { href: "/command-line", icon: "terminal", label: "Command line" },
  { href: "/agent-skills", icon: "sparkle", label: "AI agent skills" },
  { href: "/guides", icon: "book", label: "Guides" },
];

export function Sidebar() {
  const path = useBarePath();
  const [mob, setMob] = useState(path.startsWith("/platform/android") || path.startsWith("/platform/ios"));
  const on = (p: string) => path === p;
  return (
    <aside className="side">
      <Link className="brand" href="/" aria-label="GetFoss home">
        <LogoMark />
        <span className="brand-t" translate="no">Get<b>Foss</b></span>
      </Link>
      <nav aria-label="Platforms">
        <Link href="/" className={"nav-i" + (on("/") ? " active" : "")}><Icon n="home" /><span className="lbl">Discover</span></Link>

        {/* desktop: expandable Mobile group */}
        <button className={"nav-i desk" + (mob ? " open" : "")} onClick={() => setMob(!mob)} aria-expanded={mob}>
          <Icon n="mobile" /><span className="lbl">Mobile</span><span className="ch"><Icon n="chevron" size={20} /></span>
        </button>
        <div className={"sub desk" + (mob ? " open" : "")}>
          <Link href="/platform/android" className={on("/platform/android") ? "active" : ""}>Android</Link>
          <Link href="/platform/ios" className={on("/platform/ios") ? "active" : ""}>iOS</Link>
        </div>

        {/* rail / bottom bar: flat items */}
        {ITEMS.map((it) => (
          <Link
            key={it.href}
            href={it.href}
            className={"nav-i" + (it.rail ? " flat" : "") + (on(it.href) ? " active" : "")}
          >
            <Icon n={it.icon} /><span className="lbl">{it.label}</span>
          </Link>
        ))}
        <Link href="/categories" className={"nav-i" + (on("/categories") ? " active" : "")}><Icon n="fa-list" /><span className="lbl">Categories</span></Link>
        <Link href="/get-app?download=1" className={"nav-i get" + (on("/get-app") ? " active" : "")}><Icon n="download" /><span className="lbl">Download app</span></Link>
        <Link href="/sponsor" className={"nav-i sponsor-nav" + (on("/sponsor") ? " active" : "")}><Icon n="heart" /><span className="lbl">Sponsor</span></Link>
      </nav>
      <div className="foot">
        <a href="https://github.com" target="_blank" rel="noreferrer">GitHub</a> , <Link href="/guides">Guides</Link> , <Link href="/about">About</Link> , <Link href="/privacy">Privacy</Link> , <Link href="/terms">Terms</Link> , <Link href="/contact">Contact</Link> , <Link href="/submit">Submit an app</Link> , <Link href="/sponsor">Sponsor</Link>
      </div>
    </aside>
  );
}
