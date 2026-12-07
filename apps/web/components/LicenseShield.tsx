import { Icon } from "./Icon";

/** Green shield beside the name of an app that has an open-source license. */
export function LicenseShield({ license, size = 16 }: { license?: string | null; size?: number }) {
  if (!license) return null;
  const label = `Open source · license ${license}`;
  return <span className="lic" role="img" aria-label={label} title={label}><Icon n="shield" size={size} /></span>;
}
