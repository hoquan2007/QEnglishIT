"use client";

import type { User } from "@/lib/auth/types";
import { QueryBuilder, failure, type Result, type Row } from "./query";

async function post(body: object): Promise<Result> {
  try {
    const response = await fetch("/api/db", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: false });
    return (await response.json()) as Result;
  } catch (e) {
    return failure((e as Error).message);
  }
}

// ─── Session ─────────────────────────────────────────────────────────────

const FRESH_MS = 60_000;
let session: { user: User | null; at: number } | null = null;
let loading: Promise<User | null> | null = null;
const listeners = new Set<(user: User | null) => void>();

function remember(user: User | null) {
  session = { user, at: Date.now() };
  listeners.forEach((l) => l(user));
  return user;
}
/** Signed-out visitors never cause a request: the server sets a readable marker next to the session cookie. */
async function loadUser(): Promise<User | null> {
  if (!document.cookie.includes("qe_signed_in=1")) return session?.user === null ? null : remember(null);
  if (session?.user && Date.now() - session.at < FRESH_MS) return session.user;
  loading ??= (async () => {
    try {
      const response = await fetch("/api/auth/session", { cache: "no-store" });
      if (!response.ok) throw new Error("session unavailable");
      return remember(((await response.json()) as { user: User | null }).user);
    } catch {
      return session?.user ?? null; // offline: keep what we knew
    } finally {
      loading = null;
    }
  })();
  return loading;
}

type AuthReply = { error: { message: string } | null };
async function authenticate(action: string, body: object = {}): Promise<AuthReply> {
  try {
    const response = await fetch(`/api/auth/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const reply = (await response.json()) as { error?: { message: string } };
    session = null;
    await loadUser();
    return { error: reply.error ?? null };
  } catch {
    return { error: { message: "Không kết nối được máy chủ. Vui lòng thử lại." } };
  }
}

const auth = {
  getUser: async () => ({ data: { user: await loadUser() } }),
  onChange(listener: (user: User | null) => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  signIn: (email: string, password: string) => authenticate("login", { email, password }),
  signUp: (values: { email: string; password: string; name: string; next: string }) => authenticate("signup", values),
  requestReset: (email: string) => authenticate("forgot", { email }),
  setPassword: (password: string, token: string | null) => authenticate("password", { password, token }),
  signOut: () => authenticate("logout"),
  googleUrl: (next: string) => `/api/auth/google?next=${encodeURIComponent(next)}`,
};

// ─── Private recordings ──────────────────────────────────────────────────

const recordings = {
  async upload(path: string, blob: Blob): Promise<{ error: Error | null }> {
    try {
      const response = await fetch(`/api/recordings/${path}`, { method: "PUT", headers: { "Content-Type": blob.type }, body: blob });
      if (response.ok) return { error: null };
      const reply = (await response.json().catch(() => null)) as { error?: { message: string } } | null;
      return { error: new Error(reply?.error?.message ?? `HTTP ${response.status}`) };
    } catch (e) {
      return { error: e as Error };
    }
  },
  async download(path: string): Promise<{ data: Blob | null }> {
    const response = await fetch(`/api/recordings/${path}`).catch(() => null);
    return { data: response?.ok ? await response.blob() : null };
  },
};

const client = {
  auth,
  recordings,
  from: (table: string) => new QueryBuilder(table, (query) => post({ query })),
  rpc: (name: string, args: Row = {}) => post({ rpc: name, args }),
};
export const dbBrowser = () => client;
