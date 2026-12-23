import { d1 } from "@/lib/db/d1";
import { randomToken, sha256 } from "./crypto";

export type Account = { id: string; email: string; email_verified_at: string | null; password_hash: string | null; google_sub: string | null };
const COLUMNS = "id, email, email_verified_at, password_hash, google_sub";
export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export async function findByEmail(email: string) {
  return (await d1.all(`SELECT ${COLUMNS} FROM auth_users WHERE email = ?`, [normalizeEmail(email)]))[0] as Account | undefined;
}

export async function createAccount(a: { email: string; name: string | null; avatar?: string | null; passwordHash?: string; googleSub?: string; verified: boolean }) {
  const id = crypto.randomUUID(), email = normalizeEmail(a.email);
  await d1.all("INSERT INTO auth_users (id, email, name, email_verified_at, password_hash, google_sub) VALUES (?, ?, ?, ?, ?, ?)",
    [id, email, a.name, a.verified ? new Date().toISOString() : null, a.passwordHash ?? null, a.googleSub ?? null]);
  await d1.all("INSERT INTO profiles (id, display_name, avatar_url) VALUES (?, ?, ?)", [id, a.name || email.split("@")[0], a.avatar ?? null]);
  await d1.all("INSERT INTO user_roles (user_id, role) VALUES (?, 'user')", [id]);
  return id;
}

/** Finds or creates the account behind a Google identity whose email Google has verified. */
export async function accountForGoogle(g: { sub: string; email: string; name: string | null; picture: string | null }) {
  const [known] = await d1.all("SELECT id FROM auth_users WHERE google_sub = ?", [g.sub]);
  if (known) return known.id as string;
  const existing = await findByEmail(g.email);
  if (!existing) return createAccount({ email: g.email, name: g.name, avatar: g.picture, googleSub: g.sub, verified: true });
  if (existing.google_sub) throw new Error("This email is linked to another Google account");
  // A password set before the address was ever confirmed may belong to someone else: drop it.
  await d1.all(
    `UPDATE auth_users SET google_sub = ?1, password_hash = CASE WHEN email_verified_at IS NULL THEN NULL ELSE password_hash END,
       email_verified_at = coalesce(email_verified_at, ?2) WHERE id = ?3`,
    [g.sub, new Date().toISOString(), existing.id]);
  return existing.id;
}

const TOKEN_LIFETIME = { verify: 24 * 3600_000, reset: 3600_000 };
export async function createEmailToken(userId: string, kind: "verify" | "reset") {
  const token = randomToken();
  await d1.all("DELETE FROM auth_tokens WHERE user_id = ? AND kind = ?", [userId, kind]);
  await d1.all("INSERT INTO auth_tokens (token_hash, user_id, kind, expires_at) VALUES (?, ?, ?, ?)", [sha256(token), userId, kind, new Date(Date.now() + TOKEN_LIFETIME[kind]).toISOString()]);
  return token;
}

/** Returns the user id once; the token is gone afterwards. */
export async function consumeEmailToken(token: string, kind: "verify" | "reset") {
  const [row] = await d1.all("DELETE FROM auth_tokens WHERE token_hash = ? AND kind = ? RETURNING user_id, expires_at", [sha256(token), kind]);
  return row && (row.expires_at as string) > new Date().toISOString() ? (row.user_id as string) : null;
}

/** Counts one attempt; false once `max` is exceeded inside the window. */
export async function allow(key: string, max: number, windowMs: number) {
  const now = Date.now(), iso = new Date(now).toISOString();
  const [row] = await d1.all(
    `INSERT INTO auth_throttle (key, hits, resets_at) VALUES (?1, 1, ?2)
     ON CONFLICT (key) DO UPDATE SET hits = CASE WHEN resets_at < ?3 THEN 1 ELSE hits + 1 END, resets_at = CASE WHEN resets_at < ?3 THEN ?2 ELSE resets_at END
     RETURNING hits`,
    [sha256(key), new Date(now + windowMs).toISOString(), iso]);
  if (Math.random() < 0.02) await d1.all("DELETE FROM auth_throttle WHERE resets_at < ?", [iso]);
  return Number(row.hits) <= max;
}
