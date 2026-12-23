// Choosing words for a round. No browser APIs here: scripts/game/minigame.test.mts runs it in Node.

import type { VocabWord } from "../types.ts";

export type GameWord = Pick<VocabWord, "id" | "word" | "ipa" | "pos" | "meaning_vi" | "definition_en" | "example_en" | "example_vi" | "cefr" | "ipa_us" | "audio_us_url" | "audio_uk_url">;
export const WORD_COLUMNS = "id, word, ipa, pos, meaning_vi, definition_en, example_en, example_vi, cefr, ipa_us, audio_us_url, audio_uk_url";

const tidy = (s: string) => s.normalize("NFC").toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[.…!?"“”]/g, " ").replace(/\s+/g, " ").trim();
/** "phần; bộ phận" → ["phần", "bộ phận"] */
export const senses = (meaning: string) => meaning.split(/[;,/]/).map(tidy).filter(Boolean);

/** Short meaning for a game tile: whole senses only, never a cut-off phrase. Null when even the first one is too long. */
export function label(meaning: string, max = 34): string | null {
  const full = meaning.normalize("NFC").trim();
  if (full.length <= max) return full;
  let kept = "";
  for (const part of full.replace(/\([^)]*\)/g, " ").split(/[;,]/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean)) {
    const next = kept ? `${kept}, ${part}` : part;
    if (next.length > max) break;
    kept = next;
  }
  return kept || null;
}

const sound = (w: GameWord) => (w.ipa_us ?? w.ipa ?? "").replace(/[/[\]ˈˌ.\s]/g, "");

/** Two words that would both be right answers to the same question: same spelling, a shared meaning, or the same sound. */
export function confusable(a: GameWord, b: GameWord) {
  if (a.word.toLowerCase() === b.word.toLowerCase()) return true;
  if (sound(a) && sound(a) === sound(b)) return true;
  const other = new Set(senses(b.meaning_vi));
  return senses(a.meaning_vi).some((s) => other.has(s));
}

/** Takes up to `n` words from the front of `pool` such that no two of them are confusable. */
export function distinct(pool: GameWord[], n: number, taken: GameWord[] = []) {
  const out: GameWord[] = [];
  for (const w of pool) {
    if (out.length >= n) break;
    if (![...taken, ...out].some((x) => confusable(x, w))) out.push(w);
  }
  return out;
}

/** Words a player can type with plain letters. */
export const typeable = (w: GameWord) => /^[a-z]{3,12}$/.test(w.word) && label(w.meaning_vi) !== null;
export const matchable = (w: GameWord) => w.word.length <= 26 && label(w.meaning_vi, 60) !== null;
export const catchable = (w: GameWord) => w.word.length <= 14 && !!(w.audio_us_url || w.audio_uk_url);

/** One word is the start of the other, so typing the longer one would fire at the shorter one first. */
export const prefixClash = (a: string, b: string) => a.startsWith(b) || b.startsWith(a);

/** The next word to drop among those already falling. */
export function nextMeteor(queue: GameWord[], falling: GameWord[]) {
  return queue.find((w) => !falling.some((f) => confusable(f, w) || prefixClash(f.word, w.word))) ?? null;
}

function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    row = next;
  }
  return row[b.length];
}

/** Wrong answers for a listening question. Half look like the target, so the ear has to do the work. */
export function decoys(target: GameWord, pool: GameWord[], n: number) {
  const near = [...pool].sort((a, b) => distance(a.word, target.word) - distance(b.word, target.word));
  const alike = distinct(near, Math.ceil(n / 2), [target]);
  return [...alike, ...distinct(pool, n - alike.length, [target, ...alike])];
}

/** Shown on a meteor: first letter and length, so synonyms are not a guessing game. */
export const hint = (word: string) => word[0] + "·".repeat(word.length - 1);
/** Letters typed by a player. `foreign` means a Vietnamese keyboard is changing them. */
export function typed(raw: string) {
  const text = raw.normalize("NFC").toLowerCase().trim();
  return { text, foreign: /[^\u0000-\u007f]/.test(text) };
}
