import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

const BLUE = "#0C85FF";
const Logo = ({ s = 44 }: { s?: number }) => (
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={BLUE} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <path d="M8 9.5h8M8 14.5h5" />
  </svg>
);

/** Satori only draws PNG/JPEG/SVG data URIs, so fetch the icon here and inline it. */
export async function inlineImage(url?: string): Promise<string | undefined> {
  if (!url) return undefined;
  try {
    const r = await fetch(url, { next: { revalidate: 86400 } });
    if (!r.ok) return undefined;
    const type = (r.headers.get("content-type") ?? "").split(";")[0].trim();
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length > 1_500_000) return undefined;
    if (type === "image/png" || type === "image/jpeg") return `data:${type};base64,${buf.toString("base64")}`;
    if (type === "image/svg+xml" || /\.svg(\?|$)/i.test(url)) return `data:image/svg+xml;base64,${buf.toString("base64")}`;
    return undefined;
  } catch {
    return undefined;
  }
}

export function ogImage(opts: { title: string; sub?: string; desc?: string; icon?: string; footer?: string }) {
  const { title, sub, desc, icon, footer } = opts;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#F4F7FB", color: "#0E1624" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 36 }}>
          {icon ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={icon} width={190} height={190} alt="" style={{ borderRadius: 42, background: "#fff", objectFit: "contain", border: "2px solid #E1E8F2" }} />
          ) : (
            <div style={{ width: 190, height: 190, borderRadius: 42, background: BLUE, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 104, fontWeight: 800 }}>
              {title.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div style={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
            <div style={{ fontSize: title.length > 18 ? 60 : 78, fontWeight: 800, display: "flex", lineHeight: 1.1 }}>{title.slice(0, 40)}</div>
            {sub && <div style={{ fontSize: 32, color: "#5B6778", marginTop: 10, display: "flex" }}>{sub}</div>}
          </div>
        </div>
        {desc && <div style={{ fontSize: 38, lineHeight: 1.35, color: "#2A3647", display: "flex" }}>{desc}</div>}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: 30, color: "#5B6778" }}>
          <span style={{ display: "flex" }}>{footer ?? "Free download · open source"}</span>
          <span style={{ display: "flex", alignItems: "center", gap: 12, color: "#0E1624", fontWeight: 700 }}>
            <Logo />
            GetFoss
          </span>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
