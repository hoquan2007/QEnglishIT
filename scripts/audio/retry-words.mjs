#!/usr/bin/env node
// Second chance for word clips that Whisper could not recognise. Several takes are made with
// different pacing, and the take that is understood best wins.
//   plan  <inventory> <live-report> <new-jobs> <new-report> <takes.json>   list the takes to synthesise
//   again <retry-jobs> <retry-report> <takes.json>   words still not understood: say them after a lead-in
//   pick  <takes.json> <takes-report> <clip-dir> <final-jobs> <final-report>   keep the best take of each word
import fs from 'node:fs';
import path from 'node:path';
import { json, wordMediaName } from './lib.mjs';
import { phraseFile, speakable } from './words.mjs';

const VOICE = { us: ['af_heart', 'af_bella', 'am_michael'], uk: ['bf_emma', 'bf_isabella', 'bm_george'] };
const [mode, ...a] = process.argv.slice(2);
if (mode === 'plan') {
  const [invPath, livePath, newJobs, newReport, out] = a;
  const inv = json(invPath), live = json(livePath).words, fresh = json(newReport), todo = [];
  const fileName = w => { try { return wordMediaName(w); } catch { return phraseFile(w); } };
  for (const w of inv.words) for (const d of ['us', 'uk']) {
    const r = live[w[`audio_${d}_url`]];
    // Not understood, or so short that the first consonant is likely cut off.
    if (r && !r.exact && (r.phon < 0.8 || r.dur < 0.45)) todo.push({ word: w.word, d, path: `words/${d}/${fileName(w.word)}-v2.mp3`, before: r.phon });
  }
  for (const j of json(newJobs)) if (fresh[j.path] && !fresh[j.path].ok) todo.push({ word: j.owner.word, d: j.owner.field.slice(6, 8), path: j.path, before: fresh[j.path].score ?? 0 });
  const seen = new Set(), takes = [];
  for (const t of todo) {
    if (seen.has(t.path)) continue;
    seen.add(t.path);
    const text = speakable(t.word), [v1, v2, v3] = VOICE[t.d];
    [[v1, `${text}.`, 0.85], [v1, text, 0.75], [v1, `${text}!`, 0.9], [v2, `${text}.`, 0.85], [v3, `${text}.`, 0.85]].forEach(([voice, say, speed], k) =>
      takes.push({ path: t.path.replace('words/', `take${k}/`), text, word: true, turns: [{ voice, text: say, speed }], final: t.path, owner: { table: 'vocab_words', word: t.word, field: `audio_${t.d}_url` } }));
  }
  fs.writeFileSync(out, JSON.stringify(takes));
  console.log(JSON.stringify({ words: seen.size, takes: takes.length }));
} else if (mode === 'again') {
  const [jobsPath, reportPath, out] = a, report = json(reportPath), takes = [];
  for (const j of json(jobsPath)) {
    if (report[j.path].ok) continue;
    const [v1, v2, v3] = VOICE[j.owner.field.slice(6, 8)];
    [[v1, 'The word is:', 0.9], [v1, 'Now, please say:', 0.8], [v2, 'The word is:', 0.9], [v3, 'The word is:', 0.9], [v2, 'Now, please say:', 0.8]].forEach(([voice, lead, speed], k) =>
      takes.push({ ...j, path: j.path.replace('words/', `lead${k}/`), final: j.path, turns: [{ voice, lead, text: `${j.text}.`, speed }] }));
  }
  fs.writeFileSync(out, JSON.stringify(takes));
  console.log(JSON.stringify({ takes: takes.length }));
} else if (mode === 'pick') {
  const [takesPath, reportPath, dir, outJobs, outReport] = a;
  const report = json(reportPath), best = new Map();
  json(takesPath).forEach((t, i) => {
    const r = report[t.path];
    if (r?.score === undefined) return;
    const rank = r.score - (i % 5) * 0.004; // equal takes: prefer the usual voice and pace
    if (!best.has(t.final) || rank > best.get(t.final).rank) best.set(t.final, { t, r, rank });
  });
  const jobs = [], final = {};
  for (const [file, { t, r }] of best) {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    fs.copyFileSync(path.join(dir, t.path), path.join(dir, file));
    jobs.push({ ...t, path: file });
    final[file] = r;
  }
  fs.writeFileSync(outJobs, JSON.stringify(jobs)); fs.writeFileSync(outReport, JSON.stringify(final));
  console.log(JSON.stringify({ words: jobs.length, understood: Object.values(final).filter(r => r.ok).length }));
} else throw new Error('Use plan, again or pick');
