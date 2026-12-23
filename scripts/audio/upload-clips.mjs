#!/usr/bin/env node
// Uploads synthesised clips that passed verify-new.py, then points the owning rows at them.
// Dry run by default; add --execute to write to Storage and the database.
// Existing files are never overwritten: a replacement must use a new path.
// Usage: node --env-file=.env.local scripts/audio/upload-clips.mjs <jobs.json> <clip-dir> <report.json> [--execute]
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { confined, json, retry, save } from './lib.mjs';

const [jobsPath, dir, reportPath, flag] = process.argv.slice(2);
const execute = flag === '--execute';
const report = json(reportPath), receiptPath = path.join(dir, `receipts-${path.basename(jobsPath)}`);
const receipts = fs.existsSync(receiptPath) ? json(receiptPath) : {};
const ready = json(jobsPath).filter(j => report[j.path]?.ok && !receipts[j.path] && fs.existsSync(confined(dir, j.path)));
const bytes = ready.reduce((n, j) => n + fs.statSync(confined(dir, j.path)).size, 0);
console.log(JSON.stringify({ execute, ready: ready.length, mb: +(bytes / 1e6).toFixed(1), rejected: Object.values(report).filter(r => !r.ok).length, already_done: Object.keys(receipts).length }));
if (!execute) process.exit(0);

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const media = sb.storage.from('media');
const ok = async q => { const r = await q; if (r.error) throw new Error(r.error.message); return r.data; };
let done = 0;
const failures = [], queue = [...ready];
async function one(j) {
  const file = confined(dir, j.path), body = fs.readFileSync(file);
  const { error } = await media.upload(j.path, body, { contentType: 'audio/mpeg', cacheControl: '31536000', upsert: false });
  if (error && !/exists/i.test(error.message)) throw new Error(error.message);
  if (error && j.owner) { // same name already stored: only accept it when it is the same file
    const old = Buffer.from(await (await ok(media.download(j.path))).arrayBuffer());
    if (!old.equals(body)) throw new Error('A different file already uses this path');
  }
  const url = media.getPublicUrl(j.path).data.publicUrl, seconds = report[j.path].dur;
  if (j.owner) {
    const patch = { [j.owner.field]: url };
    if (j.owner.table === 'question_groups') patch.audio_duration_seconds = Math.round(seconds);
    let q = sb.from(j.owner.table).update(patch);
    q = j.owner.id ? q.eq('id', j.owner.id) : q.eq('word', j.owner.word);
    const rows = await ok(q.select('id'));
    if (!rows.length) throw new Error('No row matched the owner');
    await ok(sb.from('media_assets').upsert({ bucket: 'media', path: j.path, kind: 'audio', owner_table: j.owner.table, owner_id: rows[0].id, duration_seconds: seconds, bytes: body.length,
      voice: [...new Set(j.turns.map(t => t.voice))].join(', '), generator: 'Kokoro-82M v1.0 (GPU)' }, { onConflict: 'bucket,path' }));
  }
  receipts[j.path] = { url, bytes: body.length };
}
await Promise.all(Array.from({ length: 10 }, async () => {
  for (let j; (j = queue.shift());) {
    try { await retry(() => one(j)); } catch (e) { failures.push({ path: j.path, error: e.message }); }
    if (++done % 200 === 0) { save(receiptPath, receipts); console.log(done, '/', ready.length, 'failures', failures.length); }
  }
}));
save(receiptPath, receipts);
console.log(JSON.stringify({ uploaded: Object.keys(receipts).length, failures: failures.length, sample: failures.slice(0, 5) }));
if (failures.length) process.exitCode = 1;
