import { cache } from "react";
import { cookies } from "next/headers";
import { d1 } from "@/lib/db/d1";
import { randomToken, sha256 } from "./crypto";
import type { User } from "./types";

const COOKIE = "qe_session";
/** Readable by scripts and holds no secret: tells the browser whether asking for a session is worthwhile. */
const HINT = "qe_signed_in";
const DAY = 86_400_000, LIFETIME = 60 * DAY;

export type Session = { user: User; admin: boolean };

export async function sessionFromToken(token: string | undefined): Promise<Session | null> {
  if (!token || token.length > 100) return null;
  const hash = sha256(token), now = Date.now();
  const [row] = await d1.all(
    `SELECT u.id, u.email, u.name, u.created_at, p.avatar_url, s.expires_at,
       EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id AND r.role = 'admin') AS admin
     FROM auth_sessions s JOIN auth_users u ON u.id = s.user_id LEFT JOIN profiles p ON p.id = u.id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
    [hash, new Date(now).toISOString()],
  );
  if (!row) return null;
  return {
    admin: row.admin === 1,
    user: {
      id: row.id as string,
      email: row.email as string,
      created_at: row.created_at as string,
      user_metadata: { full_name: row.name as string | null, avatar_url: row.avatar_url as string | null },
    },
  };
}

/** Looked up once per request. */
export const currentSession = cache(async (): Promise<Session | null> => sessionFromToken((await cookies()).get(COOKIE)?.value));

export const hasSessionCookie = (jar: { get(name: string): { value: string } | undefined }) => jar.get(COOKIE)?.value;

/** Signs the visitor in. Only callable from a route handler. */
export async function startSession(userId: string) {
  const token = randomToken(), now = Date.now(), expires = new Date(now + LIFETIME);
  await d1.all("DELETE FROM auth_sessions WHERE expires_at < ?", [new Date(now).toISOString()]);
  await d1.all("INSERT INTO auth_sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)", [sha256(token), userId, expires.toISOString()]);
  const jar = await cookies(), options = { path: "/", sameSite: "lax", secure: process.env.NODE_ENV === "production", expires } as const;
  jar.set(COOKIE, token, { ...options, httpOnly: true });
  jar.set(HINT, "1", options);
}

export async function endSession() {
  const jar = await cookies(), token = jar.get(COOKIE)?.value;
  if (token) await d1.all("DELETE FROM auth_sessions WHERE token_hash = ?", [sha256(token)]);
  jar.delete(COOKIE);
  jar.delete(HINT);
}

export const endAllSessions = (userId: string) => d1.all("DELETE FROM auth_sessions WHERE user_id = ?", [userId]);
