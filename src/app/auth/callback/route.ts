import { NextResponse, type NextRequest } from "next/server";
import { authDestination } from "@/lib/auth-redirect";
import { supabaseServer } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = authDestination(searchParams.get("next"));
  if (code) {
    const supabase = await supabaseServer();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) return NextResponse.redirect(new URL(next, origin));
  }

  const retry = new URL(next === "/reset-password" ? "/forgot-password" : "/login", origin);
  if (retry.pathname === "/login") retry.searchParams.set("next", next);
  retry.searchParams.set("authError", searchParams.get("error") === "access_denied" ? "denied" : "callback");
  return NextResponse.redirect(retry);
}
