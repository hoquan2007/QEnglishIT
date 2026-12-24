// Lists every English word and sentence that a learner can tap in the lessons, as synthesis jobs.
//   node --no-warnings scripts/audio/lesson-lines.mts <jobs.json>
// Clip names come from the voice and the text (src/lib/voice-clip.ts), as in speech-lines.mts.
import fs from "node:fs";
import path from "node:path";
import { clipPath } from "../../src/lib/voice-clip.ts";
import { lineVoice, tapWord, TAP_VOICE } from "../../src/lib/tap.ts";

type Job = { path: string; text: string; word?: boolean; turns: { voice: string; text: string }[] };
const jobs = new Map<string, Job>(), forms = new Map<string, number>();
const load = (dir: string) => fs.readdirSync(`content/${dir}`, { recursive: true }).map(String).filter((f) => f.endsWith(".json") && !/headwords|_specs/.test(f)).sort()
  .flatMap((f) => { const j = JSON.parse(fs.readFileSync(path.join("content", dir, f), "utf8")); return Array.isArray(j) ? j : [j]; });
const read = (text?: string | null) => {
  for (const token of (text ?? "").split(/[^A-Za-z'’-]+/)) { const w = tapWord(token); if (w) forms.set(w, (forms.get(w) ?? 0) + 1); }
};
const line = (text?: string | null, voice = TAP_VOICE) => {
  if (!text?.trim()) return;
  read(text);
  if (text.length > 400) return; // whole paragraphs keep the browser voice
  const p = clipPath(voice, text);
  jobs.set(p, { path: p, text, turns: [{ voice, text }] });
};

const headwords = new Set<string>();
for (const file of load("vocab")) for (const w of file.word ? [file] : (file.lessons ?? []).flatMap((l: { words?: unknown[] }) => l.words ?? [])) {
  if (!w.meaning_vi) continue; // collections only point at words
  headwords.add(w.word.toLowerCase());
  for (const e of w.examples ?? [{ en: w.example_en }]) line(e.en);
  for (const c of w.collocations ?? []) line(c.en);
}
for (const p of load("phrases")) { line(p.phrase); for (const e of p.examples) line(e.en); }
for (const l of load("listening")) for (const s of l.segments ?? []) line(s.en, lineVoice(s.speaker));
for (const g of load("grammar")) for (const e of g.examples ?? []) line(e.en);
for (const r of load("reading")) { for (const p of r.paragraphs) line(p.en); for (const v of r.vocabulary ?? []) line(v.word); }
for (const t of load("tests")) for (const g of t.groups ?? []) { read(g.passage); read(g.transcript); for (const q of g.questions) { read(q.question_text); for (const o of q.options ?? []) read(o.text); } }

// Inflected forms ("running", "children") have no headword recording of their own.
for (const [w, n] of forms) if (n >= 2 && !headwords.has(w)) {
  const p = clipPath(TAP_VOICE, w);
  jobs.set(p, { path: p, text: w, word: true, turns: [{ voice: TAP_VOICE, text: w }] });
}
fs.writeFileSync(process.argv[2], JSON.stringify([...jobs.values()]));
const all = [...jobs.values()];
console.log(JSON.stringify({ clips: all.length, words: all.filter((j) => j.word).length, characters: all.reduce((n, j) => n + j.text.length, 0) }));
