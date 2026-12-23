import { NextResponse, type NextRequest } from "next/server";
import { authDestination } from "@/lib/auth-redirect";
import { startSession } from "@/lib/auth/session";
import { consumeEmailToken } from "@/lib/auth/users";
import { d1 } from "@/lib/db/d1";

export const dynamic = "force-dynamic";

/** Target of the link in the sign-up email. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = authDestination(searchParams.get("next")), token = searchParams.get("token");
  const userId = token ? await consumeEmailToken(token, "verify") : null;
  if (!userId) return NextResponse.redirect(new URL(`/login?${new URLSearchParams({ next, authError: "callback" })}`, origin));
  await d1.all("UPDATE auth_users SET email_verified_at = coalesce(email_verified_at, ?) WHERE id = ?", [new Date().toISOString(), userId]);
  await startSession(userId);
  return NextResponse.redirect(new URL(next, origin));
}
