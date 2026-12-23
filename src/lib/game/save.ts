"use client";

import { useSyncExternalStore } from "react";
import { HEROES } from "./data";

export type Save = {
  hero: string | null;
  cash: number;
  energy: number;
  xp: number;
  done: string[];
  bag: Record<string, number>;
  phrases: { en: string; vi: string }[];
  met: string[];
};

const KEY = "qe:city:v1";
export const EMPTY: Save = { hero: null, cash: 0, energy: 80, xp: 0, done: [], bag: {}, phrases: [], met: [] };
let state: Save | null = null;
const listeners = new Set<() => void>();

function parse(raw: string | null): Save {
  try {
    const v = JSON.parse(raw ?? "null") as Partial<Save> | null;
    if (!v || typeof v !== "object") return EMPTY;
    const num = (x: unknown, d: number) => (typeof x === "number" && Number.isFinite(x) ? Math.max(0, x) : d);
    const strings = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === "string") : []);
    return {
      hero: HEROES.some((h) => h.id === v.hero) ? v.hero! : null,
      cash: num(v.cash, 0),
      energy: Math.min(100, num(v.energy, 80)),
      xp: num(v.xp, 0),
      done: strings(v.done),
      met: strings(v.met),
      bag: v.bag && typeof v.bag === "object" ? Object.fromEntries(Object.entries(v.bag).filter(([, n]) => typeof n === "number" && n > 0)) : {},
      phrases: Array.isArray(v.phrases) ? v.phrases.filter((p) => typeof p?.en === "string" && typeof p?.vi === "string") : [],
    };
  } catch {
    return EMPTY;
  }
}

function read() {
  if (!state) {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(KEY);
    } catch {}
    state = parse(raw);
  }
  return state;
}

export function updateSave(change: (s: Save) => Partial<Save>) {
  const old = read();
  state = { ...old, ...change(old) };
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {}
  listeners.forEach((l) => l());
}

export const getSave = read;

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}
export function useSave() {
  return useSyncExternalStore(subscribe, read, () => EMPTY);
}

export const levelOf = (xp: number) => Math.floor(xp / 120) + 1;
