import { env } from "cloudflare:workers";
import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { authDestination } from "@/lib/auth-redirect";
import { sha256 } from "@/lib/auth/crypto";
import { startSession } from "@/lib/auth/session";
import { accountForGoogle } from "@/lib/auth/users";

export const dynamic = "force-dynamic";

type Claims = { iss: string; aud: string; exp: number; nonce?: string; sub: string; email?: string; email_verified?: boolean; name?: string; picture?: string };

/** Trades the code for the visitor's identity. The token comes straight from Google over TLS. */
async function identify(code: string, verifier: string, redirectUri: string): Promise<Claims> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({
      code, client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET, redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: verifier,
    }),
  });
  if (!response.ok) throw new Error(`Google token endpoint answered ${response.status}`);
  const { id_token: idToken } = (await response.json()) as { id_token: string };
  const claims = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString("utf8")) as Claims;
  if (!["https://accounts.google.com", "accounts.google.com"].includes(claims.iss) || claims.aud !== env.GOOGLE_CLIENT_ID
    || claims.exp * 1000 < Date.now() || claims.nonce !== sha256(verifier)) throw new Error("Invalid Google identity token");
  return claims;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const jar = await cookies();
  let saved: { state?: string; verifier?: string; next?: string } = {};
  try {
    saved = JSON.parse(jar.get("qe_oauth")?.value ?? "{}");
  } catch {
    // treated as a missing cookie below
  }
  jar.delete({ name: "qe_oauth", path: "/auth/callback" });
  const next = authDestination(saved.next ?? null), code = searchParams.get("code");
  if (code && saved.verifier && saved.state && saved.state === searchParams.get("state")) {
    try {
      const claims = await identify(code, saved.verifier, `${origin}/auth/callback`);
      if (!claims.email || !claims.email_verified) throw new Error("Google account has no verified email");
      await startSession(await accountForGoogle({ sub: claims.sub, email: claims.email, name: claims.name ?? null, picture: claims.picture ?? null }));
      return NextResponse.redirect(new URL(next, origin));
    } catch (e) {
      console.error("google sign-in failed", e);
    }
  }
  const retry = new URL("/login", origin);
  retry.searchParams.set("next", next);
  retry.searchParams.set("authError", searchParams.get("error") === "access_denied" ? "denied" : "callback");
  return NextResponse.redirect(retry);
}
