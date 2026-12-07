import { SITE } from "@/lib/site";

export const revalidate = 86400;

/** RFC 9116 security contact. */
export function GET() {
  const body = [
    `Contact: ${SITE.repo}/security/advisories/new`,
    ...(SITE.email ? [`Contact: mailto:${SITE.email}`] : []),
    `Expires: ${new Date(Date.now() + 365 * 86_400_000).toISOString()}`,
    "Preferred-Languages: en",
    `Canonical: ${SITE.url}/.well-known/security.txt`,
    `Policy: ${SITE.repo}/blob/main/SECURITY.md`,
    "",
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/plain; charset=utf-8" } });
}
