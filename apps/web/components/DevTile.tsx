import Link from "@/components/Link";
import { catalogByOwner } from "@/lib/catalog";

export interface DevLite { login: string; avatar: string; type?: string }

export function DevTile({ dev }: { dev: DevLite }) {
  const n = catalogByOwner(dev.login).length;
  return (
    <Link href={`/developer/${dev.login}`} className="card app-tile dev-tile">
      {/* developer = a person/org, so their profile photo is the right image here */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="dev-av" src={dev.avatar} alt="" loading="lazy" />
      <span className="t" translate="no">{dev.login}</span>
      <span className="v">{dev.type === "Organization" ? "Organization" : "Developer"}</span>
      <span className="c">{n ? `${n} app${n > 1 ? "s" : ""} on GetFoss` : "View projects"}</span>
    </Link>
  );
}

export function DevGrid({ devs, empty }: { devs: DevLite[]; empty?: string }) {
  if (!devs.length) return <div className="empty">{empty ?? "No developers found."}</div>;
  return <div className="grid">{devs.map((d) => <DevTile key={d.login} dev={d} />)}</div>;
}
