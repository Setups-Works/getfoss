import Link from "@/components/Link";
import { PLATFORMS, PLATFORM_ORDER } from "@/lib/platforms";

export type SearchType = "all" | "apps" | "repos" | "devs" | "cli" | "skills";

const TYPES: { id: SearchType; label: string }[] = [
  { id: "all", label: "All" },
  { id: "apps", label: "Apps" },
  { id: "repos", label: "Repositories" },
  { id: "devs", label: "Developers" },
  { id: "cli", label: "Command line" },
  { id: "skills", label: "AI skills" },
];

function href(q: string, type: SearchType, platform?: string) {
  const p = new URLSearchParams({ q });
  if (type !== "all") p.set("type", type);
  if (platform && (type === "all" || type === "apps")) p.set("platform", platform);
  return `/search?${p.toString()}`;
}

export function SearchFilters({ q, type, platform }: { q: string; type: SearchType; platform?: string }) {
  const showPlatforms = type === "all" || type === "apps";
  return (
    <div className="filters">
      <div className="chips" role="tablist" aria-label="Result type">
        {TYPES.map((t) => (
          <Link prefetch={false} key={t.id} href={href(q, t.id, platform)} role="tab" aria-selected={type === t.id} className={"chip" + (type === t.id ? " on" : "")}>
            {t.label}
          </Link>
        ))}
      </div>
      {showPlatforms && (
        <div className="chips" aria-label="Platform">
          <Link prefetch={false} href={href(q, type)} className={"chip sm" + (!platform ? " on" : "")}>Any platform</Link>
          {PLATFORM_ORDER.map((id) => (
            <Link prefetch={false} key={id} href={href(q, type, id)} className={"chip sm" + (platform === id ? " on" : "")}>{PLATFORMS[id].label}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
