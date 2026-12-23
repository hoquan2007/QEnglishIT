import { NextResponse, type NextRequest } from "next/server";
import { hasSessionCookie, sessionFromToken } from "@/lib/auth/session";

const PROTECTED = ["/tien-do-hoc-tap", "/account-profile", "/hop-thu", "/vocabulary-sets", "/vocabulary-cart", "/admin"];

/** Pages that need an account: check the session before rendering them. */
export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (!PROTECTED.some((p) => path === p || path.startsWith(p + "/"))) return NextResponse.next();
  if (await sessionFromToken(hasSessionCookie(request.cookies))) return NextResponse.next();
  const url = request.nextUrl.clone();
  url.pathname = "/login";
  url.searchParams.set("next", path);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/tien-do-hoc-tap/:path*", "/account-profile/:path*", "/hop-thu/:path*", "/vocabulary-sets/:path*", "/vocabulary-cart/:path*", "/admin/:path*"],
};
