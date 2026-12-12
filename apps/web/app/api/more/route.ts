import { NextResponse } from "next/server";

/**
 * Installed mobile apps still ask for apps beyond the catalog. That needed GitHub search, which the site
 * no longer uses (ecosyste.ms has no equivalent), so the answer is always "nothing more".
 */
export function GET() {
  return NextResponse.json({ apps: [], end: true });
}
