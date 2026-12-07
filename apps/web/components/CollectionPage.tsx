import { Grid } from "@/components/AppTile";
import { JsonLd } from "@/components/JsonLd";
import { ensureRuntime } from "@/lib/admin/runtime";
import { COLLECTIONS, loadCollection, type CollectionId } from "@/lib/collections";
import { breadcrumbSchema, itemListSchema } from "@/lib/seo";

export async function CollectionPage({ id, children }: { id: CollectionId; children: React.ReactNode }) {
  await ensureRuntime();
  const c = COLLECTIONS[id];
  const apps = await loadCollection(id);
  return (
    <>
      <JsonLd data={[itemListSchema(c.title, apps, c.path), breadcrumbSchema([{ name: "Home", path: "/" }, { name: c.title, path: c.path }])]} />
      <section className="sec" style={{ marginTop: 24 }}>
        <div className="sec-h"><h1>{c.title}</h1>{apps.length > 0 && <span style={{ fontSize: 14 }}>{apps.length} projects</span>}</div>
        <p className="cat-sub">{children}</p>
        <Grid apps={apps} bare empty="GitHub isn’t answering right now. Try again in a few minutes." />
      </section>
    </>
  );
}
