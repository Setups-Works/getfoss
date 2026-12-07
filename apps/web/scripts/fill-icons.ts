/**
 * Fills in `icon` for catalog apps that don't have one yet (fast: no discovery, no release checks).
 *   npm run icons            only apps without an icon
 *   npm run icons -- --all   recompute every app's icon (after changing the icon rules)
 */
import { readFileSync, writeFileSync } from "node:fs";
import { getIcon, pmap, type App } from "../lib/github";

async function main() {
  const cat = JSON.parse(readFileSync("data/catalog.json", "utf8")) as { generatedAt: string; apps: App[] };
  const all = process.argv.includes("--all");
  const missing = all ? cat.apps : cat.apps.filter((a) => !a.icon);
  console.log(`checking ${missing.length} of ${cat.apps.length} apps…`);
  let found = 0;
  await pmap(missing, 8, async (a) => {
    const icon = await getIcon(a.owner, a.name, true);
    if (icon && icon !== a.icon) { a.icon = icon; found++; } // keep the old icon if nothing better is found
  });
  writeFileSync("data/catalog.json", JSON.stringify(cat));
  console.log(`✓ ${found} icons set or changed; ${cat.apps.filter((a) => !a.icon).length} still use the platform placeholder`);
}

main().catch((e) => { console.error(e); process.exit(1); });
