"use client";

import { useSyncExternalStore } from "react";
import { dbBrowser } from "../db/client";
import type { GameKey } from "./catalog";
import type { DeckId } from "./deck";
import { reviewUpdates, xpFor, type Outcome, type Progress } from "./round";

// ─── On this device ──────────────────────────────────────────────────────

type Local = { best: Partial<Record<GameKey, number>>; muted: boolean };
const KEY = "qe:mini:v1";
const EMPTY: Local = { best: {}, muted: false };
let state: Local | null = null;
const listeners = new Set<() => void>();

function read(): Local {
  if (state) return state;
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Partial<Local> | null;
    const best = Object.fromEntries(Object.entries(v?.best ?? {}).filter(([, n]) => typeof n === "number" && Number.isFinite(n)));
    state = { best, muted: v?.muted === true };
  } catch {
    state = EMPTY;
  }
  return state;
}
function write(change: Partial<Local>) {
  state = { ...read(), ...change };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
export const useLocal = () => useSyncExternalStore(subscribe, read, () => EMPTY);
export const isMuted = () => read().muted;
export const toggleMuted = () => write({ muted: !read().muted });

/** Keeps the device record; true when this round beats it. */
export function keepBest(game: GameKey, score: number) {
  if (score <= (read().best[game] ?? 0)) return false;
  write({ best: { ...read().best, [game]: score } });
  return true;
}

// ─── In the account ──────────────────────────────────────────────────────

export type Saved = { status: "guest" } | { status: "saved"; xp: number; scheduled: number } | { status: "failed" };

/** XP, streak, record and review schedule of a signed-in player. */
export async function saveRound(game: GameKey, deck: DeckId, o: Outcome): Promise<Saved> {
  const db = dbBrowser();
  const { data } = await db.auth.getUser();
  if (!data.user) return { status: "guest" };
  if (!o.total) return { status: "saved", xp: 0, scheduled: 0 };
  const user_id = data.user.id, xp = xpFor(o), updated_at = new Date().toISOString();
  const words = [...o.wrong, ...o.right].slice(0, 90); // a statement takes 100 parameters
  const [study, known, record] = await Promise.all([
    db.rpc("record_study", { _activity: "mini_game", _ref: `${game}:${deck}`, _correct: o.correct, _total: o.total, _xp: xp, _seconds: o.seconds }),
    db.from("user_vocab_progress").select("word_id, ease, interval_days, reps, lapses, due_at").in("word_id", words),
    db.from("user_progress").select("score").eq("item_type", "mini_game").eq("item_id", game).maybeSingle(),
  ]);
  if (study.error || known.error || record.error) return { status: "failed" };
  const changes = reviewUpdates(o, (known.data ?? []) as Progress[]).map((c) => ({ user_id, ...c, updated_at }));
  const writes = await Promise.all([
    changes.length ? db.from("user_vocab_progress").upsert(changes) : null,
    o.score > (record.data?.score ?? 0) ? db.from("user_progress").upsert({ user_id, item_type: "mini_game", item_id: game, status: "completed", score: o.score, updated_at }) : null,
  ]);
  if (writes.some((w) => w?.error)) return { status: "failed" };
  return { status: "saved", xp, scheduled: o.wrong.length };
}
