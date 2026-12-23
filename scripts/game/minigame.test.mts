import test from "node:test";
import assert from "node:assert/strict";
import { confusable, decoys, distinct, hint, label, nextMeteor, typeable, typed, type GameWord } from "../../src/lib/minigame/words.ts";
import { multiplier, reviewUpdates, Round, xpFor } from "../../src/lib/minigame/round.ts";

const w = (word: string, meaning_vi: string, ipa: string | null = null): GameWord =>
  ({ id: word, word, meaning_vi, ipa, pos: null, definition_en: null, example_en: null, example_vi: null, cefr: null, audio_us_url: `/media/${word}.mp3` });

test("words that would share an answer are never offered together", () => {
  assert.ok(confusable(w("buy", "mua"), w("purchase", "mua, sắm")));
  assert.ok(confusable(w("part", "phần; bộ phận"), w("component", "Bộ phận (máy)")));
  assert.ok(confusable(w("right", "đúng", "/raɪt/"), w("write", "viết", "/ˈraɪt/")));
  assert.ok(!confusable(w("prison", "nhà tù"), w("justice", "công lý")));
  const picked = distinct([w("buy", "mua"), w("purchase", "mua"), w("sell", "bán")], 3);
  assert.deepEqual(picked.map((x) => x.word), ["buy", "sell"]);
});

test("labels keep whole meanings", () => {
  assert.equal(label("phần; bộ phận"), "phần; bộ phận");
  assert.equal(label("công lý, nguyên tắc đối xử công bằng theo luật và đạo đức"), "công lý");
  assert.equal(label("ngăn điều xấu đến gần hoặc trở nên nghiêm trọng"), null);
});

test("meteors on screen can always be told apart by typing", () => {
  const car = w("car", "xe hơi"), carpet = w("carpet", "thảm"), dog = w("dog", "chó");
  assert.equal(nextMeteor([carpet, dog], [car])?.word, "dog");
  assert.equal(nextMeteor([carpet], [car]), null);
  assert.ok(!typeable(w("pass on", "chuyển")) && !typeable(w("e-mail", "thư")));
  assert.equal(hint("book"), "b···");
  assert.deepEqual(typed(" Book "), { text: "book", foreign: false });
  assert.ok(typed("bôk").foreign);
});

test("decoys exclude the target and anything that sounds the same", () => {
  const pool = [w("sheep", "con cừu", "ʃiːp"), w("ship", "con tàu", "ʃɪp"), w("write", "viết", "raɪt"), w("rite", "nghi lễ", "raɪt"), w("chair", "ghế"), w("tree", "cây")];
  const got = decoys(pool[2], pool, 3).map((x) => x.word);
  assert.equal(new Set(got).size, 3);
  assert.ok(!got.includes("write") && !got.includes("rite"));
  assert.ok(decoys(pool[1], pool, 3).some((x) => x.word === "sheep"));
});

test("combo multiplies points and a miss resets it", () => {
  const r = new Round();
  for (const id of ["a", "b", "c", "d"]) assert.equal(r.hit(id), 10);
  assert.equal(r.hit("e"), 20);
  r.miss("a");
  assert.equal(r.hit("f"), 10);
  const o = r.outcome(59.6);
  assert.deepEqual([o.score, o.bestCombo, o.correct, o.total, o.seconds], [70, 5, 6, 7, 60]);
  assert.deepEqual([o.wrong, o.right], [["a"], ["b", "c", "d", "e", "f"]]);
  assert.equal(xpFor(o), 5);
  assert.equal(multiplier(1000), 4);
});

test("only due words move forward, and missed words are scheduled once", () => {
  const now = Date.now(), day = 86_400_000;
  const p = (word_id: string, interval_days: number, due: number) => ({ word_id, ease: 2.5, interval_days, reps: 2, lapses: 0, due_at: new Date(now + due).toISOString() });
  const o = { score: 0, bestCombo: 0, correct: 0, total: 0, seconds: 0, right: ["due", "early", "unknown"], wrong: ["new", "relearning", "old"] };
  const changes = reviewUpdates(o, [p("due", 6, -day), p("early", 6, day), p("relearning", 0, 60_000), p("old", 30, day)], now);
  assert.deepEqual(changes.map((c) => c.word_id), ["new", "old", "due"]);
  assert.deepEqual(changes.map((c) => c.interval_days), [0, 0, 15]);
});
