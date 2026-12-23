// Score of one round, and what it changes in the player's review schedule.

import { nextReview, type SrsState } from "../srs.ts";

export type Outcome = { score: number; bestCombo: number; correct: number; total: number; right: string[]; wrong: string[]; seconds: number };

export const multiplier = (combo: number) => Math.min(4, 1 + Math.floor(combo / 4));

export class Round {
  score = 0;
  combo = 0;
  bestCombo = 0;
  correct = 0;
  total = 0;
  private right = new Set<string>();
  private wrong = new Set<string>();

  /** Returns the points earned. */
  hit(id: string, points = 10) {
    const earned = points * multiplier(this.combo);
    this.score += earned;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.correct++;
    this.total++;
    this.right.add(id);
    return earned;
  }
  miss(id: string) {
    this.combo = 0;
    this.total++;
    this.wrong.add(id);
  }
  /** A word missed even once in the round counts as wrong. */
  outcome(seconds: number): Outcome {
    return { score: this.score, bestCombo: this.bestCombo, correct: this.correct, total: this.total, right: [...this.right].filter((id) => !this.wrong.has(id)), wrong: [...this.wrong], seconds: Math.round(seconds) };
  }
}

/** One XP per different word answered right, at most 20 a round, so repeating one word earns nothing. */
export const xpFor = (o: Outcome) => Math.min(20, o.right.length);

export type Progress = SrsState & { word_id: string; due_at: string };

/**
 * Review changes after a round. Missed words come back soon ("Quên"), unless they are already waiting to be
 * relearned. Right answers only count for words that are due: playing again must not push reviews away.
 */
export function reviewUpdates(o: Outcome, known: Progress[], now = Date.now()) {
  const byId = new Map(known.map((p) => [p.word_id, p]));
  const pick = ({ ease, interval_days, reps, lapses }: SrsState) => ({ ease, interval_days, reps, lapses });
  const missed = o.wrong.filter((id) => byId.get(id)?.interval_days !== 0)
    .map((id) => ({ word_id: id, ...nextReview(pick(byId.get(id) ?? { ease: 2.5, interval_days: 0, reps: 0, lapses: 0 }), 0) }));
  const passed = o.right.filter((id) => byId.has(id) && Date.parse(byId.get(id)!.due_at) <= now)
    .map((id) => ({ word_id: id, ...nextReview(pick(byId.get(id)!), 2) }));
  return [...missed, ...passed];
}
