"use client";

import { dbBrowser } from "../db/client";
import { shuffle } from "../utils";
import { LEVELS, type Level } from "./catalog";
import { WORD_COLUMNS, type GameWord } from "./words";

/** "level:A2", "due" or "lesson:<collection>/<lesson>" */
export type DeckId = `level:${Level}` | "due" | `lesson:${string}`;

const inLesson = `vocab_lesson_words(vocab_words(${WORD_COLUMNS}))`;
type LessonRow = { vocab_lesson_words: { vocab_words: GameWord | null }[] } | null;

export async function loadDeck(deck: DeckId): Promise<GameWord[]> {
  const db = dbBrowser();
  let words: (GameWord | null)[];
  if (deck === "due") {
    const { data, error } = await db.from("user_vocab_progress").select(`due_at, vocab_words(${WORD_COLUMNS})`).lte("due_at", new Date().toISOString()).order("due_at").limit(80);
    if (error) throw new Error(error.message);
    words = (data ?? []).map((r) => r.vocab_words as GameWord | null);
  } else {
    let query = db.from("vocab_lessons").select(inLesson);
    if (deck.startsWith("level:")) {
      query = query.eq("slug", shuffle([...LEVELS[deck.slice(6) as Level].lessons])[0]);
    } else {
      const [collection, lesson] = deck.slice(7).split("/");
      const { data: col } = await db.from("vocab_collections").select("id").eq("slug", collection).maybeSingle();
      query = query.eq("collection_id", col?.id ?? "").eq("slug", lesson ?? "");
    }
    const { data, error } = await query.limit(1);
    if (error) throw new Error(error.message);
    words = ((data?.[0] as LessonRow)?.vocab_lesson_words ?? []).map((r) => r.vocab_words);
  }
  return shuffle(words.filter((w): w is GameWord => !!w));
}

export type CollectionOption = { id: string; slug: string; title: string };
export type LessonOption = { slug: string; title: string; title_vi: string | null; day_number: number | null };
export async function listCollections() {
  const { data } = await dbBrowser().from("vocab_collections").select("id, slug, title").order("family").order("sort_order");
  return (data ?? []) as CollectionOption[];
}
export async function listLessons(collectionId: string) {
  const { data } = await dbBrowser().from("vocab_lessons").select("slug, title, title_vi, day_number").eq("collection_id", collectionId).order("sort_order");
  return (data ?? []) as LessonOption[];
}
