#!/usr/bin/env node
// Turns every gap in the live audio into synthesis jobs for synth-gpu.py:
//   groups  listening groups of published tests that have no audio
//   words   vocabulary entries without a US or UK clip
//   pron    every pronunciation lesson: ten example words with a pause after each
// Usage: node --env-file=.env.local scripts/audio/plan-missing.mjs <groups|words|pron> <inventory.json> <jobs.json>
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { listeningJobs } from './tts-listening.mjs';
import { json, wordMediaName } from './lib.mjs';
import { phraseFile, speakable } from './words.mjs';

const [kind, inventoryPath, out] = process.argv.slice(2);
const inv = json(inventoryPath), jobs = [];
const VOICE = { us: 'af_heart', uk: 'bf_emma' };

if (kind === 'words') {
  for (const w of inv.words) for (const d of ['us', 'uk']) {
    if (w[`audio_${d}_url`]) continue;
    let name;
    try { name = wordMediaName(w.word); } catch { name = phraseFile(w.word); }
    const text = speakable(w.word);
    if (!text) { console.warn('skipped', w.word); continue; }
    jobs.push({ path: `words/${d}/${name}.mp3`, text, word: true, turns: [{ voice: VOICE[d], text }], owner: { table: 'vocab_words', word: w.word, field: `audio_${d}_url` } });
  }
} else if (kind === 'pron') {
  for (const p of inv.pron) {
    const list = [...p.example_words.map(w => w.word), ...(p.example_words.length ? [] : p.minimal_pairs.flatMap(m => [m.a, m.b]))];
    if (!list.length) { console.warn('no example words', p.slug); continue; }
    jobs.push({ path: `pronunciation/${p.slug}-v2.mp3`, text: list.join('\n'), turns: list.map(text => ({ voice: VOICE.uk, text: `${text}.`, pause: 0.8, speed: 0.9, lead: 'Now, please say:' })), owner: { table: 'pronunciation_lessons', id: p.id, field: 'audio_url' } });
  }
} else if (kind === 'groups') {
  const cfg = json('scripts/audio/local.config.json');
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
  const missing = new Set(inv.groups.filter(g => g.transcript && !g.audio_url).map(g => g.id));
  for (const test of inv.tests.filter(t => t.is_published)) {
    const mine = inv.groups.filter(g => g.test_id === test.id && missing.has(g.id));
    if (!mine.length) continue;
    const { data, error } = await sb.from('question_groups').select('id,part,section,group_order,transcript,audio_url,questions(number,question_text,options)').eq('test_id', test.id).limit(1000);
    if (error) throw new Error(error.message);
    const groups = data.filter(g => missing.has(g.id) && g.transcript).map(g => ({ ...g, questions: g.questions.sort((a, b) => a.number - b.number) }));
    for (const g of groups) {
      const [job] = listeningJobs({ slug: test.slug, exam_type: test.exam_type, groups: [g] });
      if (!job) { console.warn('not a listening group', test.slug, g.group_order); continue; }
      const turns = job.turns.map(t => {
        const voice = cfg.voices[job.speakers[t.speaker] || cfg.speakers[t.speaker]];
        if (!voice) throw new Error(`No voice for speaker ${t.speaker} in ${test.slug}#${g.group_order}`);
        return { voice: voice.id, text: t.en.replace(/^\(([A-D])\)\s*/gm, '$1. '), pause: t.question ? (job.difficulty <= 2 ? 8 : 5) : 0.6 };
      });
      jobs.push({ path: job.relative, text: turns.map(t => t.text).join('\n'), turns, owner: { table: 'question_groups', id: g.id, field: 'audio_url' } });
    }
  }
} else throw new Error('First argument must be groups, words or pron');

const paths = new Map();
for (const j of jobs) {
  if (paths.has(j.path) && JSON.stringify(paths.get(j.path).owner) !== JSON.stringify(j.owner)) throw new Error(`Two owners for ${j.path}`);
  paths.set(j.path, j);
}
fs.writeFileSync(out, JSON.stringify([...paths.values()], null, 1));
console.log(JSON.stringify({ kind, jobs: paths.size, characters: [...paths.values()].reduce((n, j) => n + j.text.length, 0) }));
