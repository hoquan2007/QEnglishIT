#!/usr/bin/env node
// Publishes thousands of short speech clips at once: they are joined into a few large R2
// objects ("packs") and listed in the media_clips table, where /media/<path> finds them.
// Uses the logged-in `cf` CLI, so no API token is needed. Clips already listed are skipped.
// Usage: node scripts/audio/pack-clips.mjs <clip-dir> <work-dir> <jobs.json>... [--execute]
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const run = promisify(execFile), BUCKET = 'qenglishit-media', DATABASE = 'e95a3f64-bd6e-473e-8a01-c708a15ecc86';
const args = process.argv.slice(2), execute = args.includes('--execute');
const [dir, work, ...jobFiles] = args.filter(a => a !== '--execute');
const cf = async (...a) => (await run(process.execPath, ['node_modules/cf/bin/cf', ...a], { maxBuffer: 64e6 })).stdout;
fs.mkdirSync(work, { recursive: true });
const donePath = path.join(work, 'published.json'), done = new Set(fs.existsSync(donePath) ? JSON.parse(fs.readFileSync(donePath, 'utf8')) : []);
const wanted = [...new Set(jobFiles.flatMap(f => JSON.parse(fs.readFileSync(f, 'utf8')).map(j => j.path)))].filter(p => !done.has(p));
const ready = wanted.filter(p => fs.existsSync(path.join(dir, p)));
console.log(JSON.stringify({ execute, wanted: wanted.length, ready: ready.length, already: done.size }));

const packs = [];
for (let i = 0; i < ready.length;) {
  const parts = [], rows = [];
  let size = 0;
  for (; i < ready.length && size < 12e6; i++) {
    const body = fs.readFileSync(path.join(dir, ready[i]));
    if (body.length < 500 || !(body[0] === 0xff || body.subarray(0, 3).toString() === 'ID3')) throw new Error(`Not an MP3: ${ready[i]}`);
    rows.push([ready[i], size, body.length]);
    parts.push(body);
    size += body.length;
  }
  const data = Buffer.concat(parts), key = `packs/${createHash('sha256').update(data).digest('hex').slice(0, 24)}.bin`;
  packs.push({ key, rows, size });
  if (execute) fs.writeFileSync(path.join(work, path.basename(key)), data);
}
console.log(JSON.stringify({ packs: packs.length, mb: Math.round(packs.reduce((n, p) => n + p.size, 0) / 1e6) }));
if (!execute) process.exit(0);

for (const p of packs) {
  const file = path.join(work, path.basename(p.key)), sql = path.join(work, 'sql');
  await cf('r2', 'objects', 'put', p.key, '--bucket-name', BUCKET, '--content-type', 'application/octet-stream', '--file', file);
  // The table is filled only after its pack is stored, so no row points at a missing object.
  fs.rmSync(sql, { recursive: true, force: true });
  fs.mkdirSync(sql);
  const lines = [];
  for (let i = 0; i < p.rows.length; i += 400) lines.push(`INSERT INTO media_clips (path, pack, start, bytes) VALUES ${p.rows.slice(i, i + 400).map(([k, s, b]) => `('${k}','${p.key}',${s},${b})`).join(',')} ON CONFLICT(path) DO NOTHING;`);
  fs.writeFileSync(path.join(sql, `${path.basename(p.key, '.bin')}.sql`), lines.join('\n'));
  await cf('d1', 'migrations', 'apply', DATABASE, '--dir', sql, '--table', 'content_loads');
  for (const [k] of p.rows) done.add(k);
  fs.writeFileSync(donePath, JSON.stringify([...done]));
  fs.rmSync(file);
  console.log(p.key, p.rows.length, 'clips', done.size, 'published');
}
