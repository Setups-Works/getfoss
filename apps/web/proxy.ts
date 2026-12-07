import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, verifyToken } from "@/lib/admin/auth";

/** First gate for /admin/*: no valid session cookie -> login. (Every admin page and action re-checks via requireAdmin().) */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (pathname === "/admin/login") return NextResponse.next();
  if (!verifyToken(req.cookies.get(COOKIE)?.value)) {
    const url = req.nextUrl.clone();
    url.pathname = "/admin/login";
    url.search = "";
    return NextResponse.redirect(url);
  }
  const res = NextResponse.next();
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Cache-Control", "no-store");
  return res;
}

export const config = { matcher: ["/admin/:path*"] };
