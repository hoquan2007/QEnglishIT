// Lists every line spoken in the city game and the daily-life stories as synthesis jobs.
//   node --no-warnings scripts/audio/speech-lines.mts <jobs.json>
// Clip names come from the voice and the text (src/lib/voice-clip.ts), so edited lines get new files.
import fs from "node:fs";
import { clipPath } from "../../src/lib/voice-clip.ts";
import { NPCS } from "../../src/lib/game/npcs.ts";
import { BUS_LINES, DIDNT_CATCH, HEROES, HERO_VOICES, ORDERS, SMALL_TALK, STREET_VOICES } from "../../src/lib/game/data.ts";
import { CAST, STORIES } from "../../src/lib/daily/stories.ts";

const jobs = new Map<string, { path: string; text: string; turns: { voice: string; text: string }[] }>();
const add = (voice: string, text: string) => {
  const path = clipPath(voice, text);
  jobs.set(path, { path, text, turns: [{ voice, text }] });
};
const hero = (text: string) => {
  for (const h of HEROES) add(HERO_VOICES[h.sex], text.replaceAll("{name}", h.name));
};

for (const n of NPCS) add(n.voice, DIDNT_CATCH.en);
for (const n of NPCS) for (const beat of Object.values(n.script)) {
  add(n.voice, beat.en);
  for (const ch of beat.choices ?? []) hero(ch.en);
}
for (const l of Object.values(BUS_LINES)) hero(l.en);
for (const o of ORDERS) add(o.voice, o.en);
for (const t of SMALL_TALK) {
  for (const v of [...STREET_VOICES.f, ...STREET_VOICES.m]) { add(v, t.en); for (const r of t.replies) add(v, r.back); }
  for (const r of t.replies) hero(r.en);
}
for (const s of STORIES) for (const [who, en] of s.lines) add(CAST[who].voice, en);
for (const s of STORIES) for (const p of s.phrases) add("af_heart", p.en);

fs.writeFileSync(process.argv[2], JSON.stringify([...jobs.values()], null, 1));
console.log(JSON.stringify({ clips: jobs.size, characters: [...jobs.values()].reduce((n, j) => n + j.text.length, 0) }));
