import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import Link from "@/components/Link";
import { Icon } from "@/components/Icon";
import { AppIcon } from "@/components/AppIcon";
import { catalogCategoryCounts, catalogCount } from "@/lib/catalog";
import { CATEGORIES, CATEGORY_ORDER } from "@/lib/categories";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";

export const metadata: Metadata = { title: "App categories", description: "Open-source apps by category (AI, developer tools, music & video, privacy and more) and by platform: Android, iOS, Windows, macOS, Linux and web.", alternates: { canonical: "/categories" } };

export const revalidate = 3600; // admin changes show up at once: the admin actions revalidate

export default async function Categories() {
  await ensureRuntime();
  const counts = catalogCategoryCounts();
  return (
    <>
      <section className="sec" style={{ marginTop: 24 }}>
        <div className="sec-h"><h1>App categories</h1></div>
        <div className="cat-grid">
          {CATEGORY_ORDER.filter((id) => counts[id]).map((id) => (
            <Link key={id} href={`/category/${id}`} className="card cat-tile">
              <span className="cat-ic cat-glyph" style={{ background: CATEGORIES[id].bg }}><Icon n={CATEGORIES[id].icon} /></span>
              <span className="t">{CATEGORIES[id].label}</span>
              <span className="c">{counts[id]} apps</span>
              <span className="go"><Icon n="right" size={18} /></span>
            </Link>
          ))}
        </div>
      </section>
      <section className="sec">
        <div className="sec-h"><h2>Platforms</h2></div>
        <div className="cat-grid">
          {PLATFORM_ORDER.map((id) => (
            <Link key={id} href={`/platform/${id}`} className="card cat-tile">
              <AppIcon name={PLATFORMS[id].label} platform={id} className="cat-ic" />
              <span className="t">{PLATFORMS[id].label}</span>
              <span className="c">{catalogCount(id)} apps</span>
              <span className="go"><Icon n="right" size={18} /></span>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
