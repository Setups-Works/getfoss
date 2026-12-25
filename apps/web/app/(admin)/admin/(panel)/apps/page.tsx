import Link from "next/link";
import { AppIcon } from "@/components/AppIcon";
import { saveDetails, toggleFeatured, toggleHidden } from "../../actions";
import { catalogEverything, categoriesOf, categoryOverride, isBlocked, isFeatured, isHidden, PICK_MIN_STARS, pickReady } from "@/lib/catalog";
import { CATEGORIES, CATEGORY_ORDER, MAX_CATEGORIES, autoCategories, isCategory } from "@/lib/categories";
import { ensureRuntime, runtime } from "@/lib/admin/runtime";
import { appPlatform } from "@/lib/icon";
import { compact } from "@/lib/format";
import { PLATFORMS, PLATFORM_ORDER, isPlatform } from "@/lib/platforms";

export const metadata = { title: "Apps" };
const PER = 40;

type Sp = { q?: string; platform?: string; category?: string; show?: string; page?: string };

export default async function AppsAdmin({ searchParams }: { searchParams: Promise<Sp> }) {
  await ensureRuntime();
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().toLowerCase();
  const platform = sp.platform && isPlatform(sp.platform) ? sp.platform : undefined;
  const category = sp.category && isCategory(sp.category) ? sp.category : undefined;
  const show = ["featured", "hidden", "manual", "blocked"].includes(sp.show ?? "") ? sp.show! : "all";
  const extras = new Set(runtime().extras.map((a) => a.fullName));
  const { o } = runtime();

  const list = catalogEverything().filter((a) => {
    if (q && !`${a.fullName} ${a.description}`.toLowerCase().includes(q)) return false;
    if (platform && !a.downloads?.[platform]) return false;
    if (category && !categoriesOf(a).includes(category)) return false;
    if (show === "featured") return isFeatured(a.fullName);
    if (show === "hidden") return isHidden(a.fullName);
    if (show === "manual") return extras.has(a.fullName);
    if (show === "blocked") return isBlocked(a.fullName);
    return true;
  });
  const page = Math.max(1, Number(sp.page) || 1);
  const rows = list.slice((page - 1) * PER, page * PER);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const link = (p: number) => `/admin/apps?${new URLSearchParams({ ...(sp.q ? { q: sp.q } : {}), ...(platform ? { platform } : {}), ...(category ? { category } : {}), ...(show !== "all" ? { show } : {}), page: String(p) })}`;

  return (
    <>
      <h1 className="adm-h1">Apps <span>{list.length}</span></h1>
      <form className="adm-filters" method="get">
        <input name="q" defaultValue={sp.q} placeholder="Search name or description" aria-label="Search apps" />
        <select name="platform" defaultValue={platform ?? ""} aria-label="Platform">
          <option value="">Any platform</option>
          {PLATFORM_ORDER.map((id) => <option key={id} value={id}>{PLATFORMS[id].label}</option>)}
        </select>
        <select name="category" defaultValue={category ?? ""} aria-label="Category">
          <option value="">Any category</option>
          {CATEGORY_ORDER.map((id) => <option key={id} value={id}>{CATEGORIES[id].label}</option>)}
        </select>
        <select name="show" defaultValue={show} aria-label="Status">
          <option value="all">All</option><option value="featured">Featured</option><option value="hidden">Hidden</option><option value="manual">Added by hand</option><option value="blocked">Blocked</option>
        </select>
        <button type="submit" className="btn-2">Filter</button>
      </form>

      <div className="card adm-table">
        {rows.length === 0 && <p className="empty">No apps match.</p>}
        {rows.map((a) => {
          const cats = categoriesOf(a), picked = categoryOverride(a.fullName);
          const featured = isFeatured(a.fullName), hidden = isHidden(a.fullName), blocked = isBlocked(a.fullName);
          return (
            <div className="adm-row" key={a.fullName}>
              <AppIcon icon={a.icon} name={a.name} platform={appPlatform(a)} className="adm-ic" />
              <div className="adm-main-cell">
                <Link href={`/app/${a.owner}/${a.name}`} target="_blank" className="adm-name">{a.fullName}</Link>
                <span className="adm-sub">★ {compact(a.stars)} · {Object.keys(a.downloads ?? {}).map((p) => PLATFORMS[p as keyof typeof PLATFORMS]?.label).filter(Boolean).join(", ") || "no installers"}{a.license ? ` · ${a.license}` : " · no license"} · {cats.map((c) => CATEGORIES[c].label).join(", ")}</span>
                <span className="adm-badges">
                  {featured && (pickReady(a) ? <i className="ok">Featured</i> : <i className="warn">Featured, not promoted: needs a license, a release and {PICK_MIN_STARS} stars</i>)}
                  {hidden && <i className="warn">Hidden</i>}
                  {blocked && <i className="bad">Blocked</i>}
                  {extras.has(a.fullName) && <i>Manual</i>}
                  {o.descriptions[a.fullName] && <i>Edited text</i>}
                  {o.notes[a.fullName] && <i>Note</i>}
                  {picked && <i>Set category</i>}
                </span>
              </div>
              <div className="adm-acts">
                <form action={toggleFeatured}><input type="hidden" name="app" value={a.fullName} /><button className="btn-2" type="submit">{featured ? "Unfeature" : "Feature"}</button></form>
                <form action={toggleHidden}><input type="hidden" name="app" value={a.fullName} /><button className="btn-2" type="submit">{hidden ? "Unhide" : "Hide"}</button></form>
              </div>
              <details className="adm-edit">
                <summary>Edit text, category &amp; note</summary>
                <form action={saveDetails}>
                  <input type="hidden" name="app" value={a.fullName} />
                  <label>Replacement description (shown on the site; empty = use GitHub’s)</label>
                  <textarea name="description" rows={3} defaultValue={o.descriptions[a.fullName] ?? ""} maxLength={400} />
                  <input type="hidden" name="categories-shown" value="1" />
                  <label>Categories (pick up to {MAX_CATEGORIES}; none = automatic: {autoCategories(a).map((c) => CATEGORIES[c].label).join(", ")})</label>
                  <div className="adm-cats">
                    {CATEGORY_ORDER.map((id) => (
                      <label key={id}><input type="checkbox" name="category" value={id} defaultChecked={!!picked?.includes(id)} />{CATEGORIES[id].label}</label>
                    ))}
                  </div>
                  <label>Private note (only you see this)</label>
                  <textarea name="note" rows={2} defaultValue={o.notes[a.fullName] ?? ""} maxLength={500} />
                  <button className="btn-dl" type="submit">Save</button>
                </form>
              </details>
            </div>
          );
        })}
      </div>

      {pages > 1 && (
        <nav className="adm-pager" aria-label="Pages">
          {page > 1 && <Link className="btn-2" href={link(page - 1)}>← Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link className="btn-2" href={link(page + 1)}>Next →</Link>}
        </nav>
      )}
    </>
  );
}
