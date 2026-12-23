#!/usr/bin/env node
// Lists every audio-bearing row in the live database with the text its audio must say.
// Read-only. Usage: node --env-file=.env.local scripts/audio/export-inventory.mjs <out.json>
import fs from 'node:fs';
import { createClient } from '@supabase/supabase-js';

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });
async function all(table, columns, order = 'id', extra = q => q) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await extra(sb.from(table).select(columns)).order(order).range(from, from + 999);
    if (error) throw new Error(`${table}: ${error.message}`);
    rows.push(...data);
    if (data.length < 1000) return rows;
  }
}
const out = process.argv[2];
if (!out) throw new Error('Usage: export-inventory.mjs <out.json>');
const [words, tests, groups, lessons, pron, phrases] = await Promise.all([
  all('vocab_words', 'id,word,lemma,pos,ipa,ipa_us,ipa_uk,audio_us_url,audio_uk_url'),
  all('tests', 'id,slug,exam_type,is_published'),
  all('question_groups', 'id,test_id,part,group_order,transcript,audio_url'),
  all('listening_lessons', '*'),
  all('pronunciation_lessons', '*'),
  all('phrases', '*'),
]);
fs.writeFileSync(out, JSON.stringify({ exported_at: new Date().toISOString(), words, tests, groups, lessons, pron, phrases }));
const test = new Map(tests.map(t => [t.id, t]));
const listen = groups.filter(g => g.transcript);
const pub = listen.filter(g => test.get(g.test_id)?.is_published);
const missingByTest = {};
for (const g of pub) if (!g.audio_url) { const s = test.get(g.test_id).slug; missingByTest[s] = (missingByTest[s] ?? 0) + 1; }
console.log(JSON.stringify({
  words: words.length, us: words.filter(w => w.audio_us_url).length, uk: words.filter(w => w.audio_uk_url).length,
  listening_groups: listen.length, with_audio: listen.filter(g => g.audio_url).length,
  published_groups: pub.length, published_with_audio: pub.filter(g => g.audio_url).length, published_missing_by_test: missingByTest,
  lessons: lessons.length, lessons_audio: lessons.filter(l => l.audio_url).length,
  pron: pron.length, pron_audio: pron.filter(l => l.audio_url).length,
  phrases: phrases.length, phrases_audio: phrases.filter(l => l.audio_url).length,
}, null, 1));
