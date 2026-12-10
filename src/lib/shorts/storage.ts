"use client";

// Tiny localStorage-backed store for the short-video feed (saved clips, seen clips,
// subtitle mode), read through useSyncExternalStore so server and client renders agree.

import { useSyncExternalStore } from "react";

const listeners = new Set<() => void>();
const cache = new Map<string, { raw: string | null; value: unknown }>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function read<T>(key: string, parse: (raw: string | null) => T): T {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(key);
  } catch {}
  const hit = cache.get(key);
  if (hit && hit.raw === raw) return hit.value as T;
  const value = parse(raw);
  cache.set(key, { raw, value });
  return value;
}

export function writeStored(key: string, raw: string) {
  try {
    localStorage.setItem(key, raw);
  } catch {}
  listeners.forEach((l) => l());
}

const EMPTY: ReadonlySet<string> = new Set();

function parseSet(raw: string | null): ReadonlySet<string> {
  try {
    const arr = JSON.parse(raw ?? "[]");
    return Array.isArray(arr) ? new Set(arr.filter((x) => typeof x === "string")) : EMPTY;
  } catch {
    return EMPTY;
  }
}

export function useStoredSet(key: string): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => read(key, parseSet), () => EMPTY);
}

export function useStoredString<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  return useSyncExternalStore(
    subscribe,
    () => read(key, (raw) => (allowed.includes(raw as T) ? (raw as T) : fallback)),
    () => fallback,
  );
}
