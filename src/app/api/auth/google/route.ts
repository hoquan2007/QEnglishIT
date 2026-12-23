import { env } from "cloudflare:workers";
import { cookies } from "next/headers";
import { authDestination } from "@/lib/auth-redirect";
import { randomToken, sha256 } from "@/lib/auth/crypto";

export const dynamic = "force-dynamic";

/** Starts "Continue with Google"; Google returns to /auth/callback. */
export async function GET(request: Request) {
  const { origin, searchParams } = new URL(request.url);
  const next = authDestination(searchParams.get("next"));
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return Response.redirect(`${origin}/login?${new URLSearchParams({ next, authError: "callback" })}`, 302);
  }
  const state = randomToken(), verifier = randomToken();
  (await cookies()).set("qe_oauth", JSON.stringify({ state, verifier, next }), {
    path: "/auth/callback", httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", maxAge: 600,
  });
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID, redirect_uri: `${origin}/auth/callback`, response_type: "code", scope: "openid email profile",
    state, nonce: sha256(verifier), code_challenge: sha256(verifier, "base64url"), code_challenge_method: "S256", prompt: "select_account",
  }).toString();
  return new Response(null, { status: 302, headers: { Location: url.href, "Cache-Control": "no-store" } });
}
