import { ensureRuntime } from "@/lib/admin/runtime";
import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { AppIcon } from "@/components/AppIcon";
import { catalogCount } from "@/lib/catalog";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";

export const metadata: Metadata = { title: "Browse open-source apps by platform", description: "Open-source apps for Android, iOS, Windows, macOS, Linux and web.", alternates: { canonical: "/categories" } };

export const revalidate = 60;

export default async function Categories() {
  await ensureRuntime();
  return (
    <section className="sec" style={{ marginTop: 24 }}>
      <div className="sec-h"><h2>Categories</h2></div>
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
  );
}
