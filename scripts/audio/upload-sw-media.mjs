#!/usr/bin/env node
/**
 * Upload native TOEIC SW media (7 examiner MP3s + 7 WebP pictures per set) and
 * register them in public.media_assets so public.sw_media_ready(revision) is true.
 *
 * Usage (dry run is the default and makes no network requests):
 *   node scripts/audio/upload-sw-media.mjs --dry-run [--only qe-sw-001 ...]
 *   node --env-file=.env.local scripts/audio/upload-sw-media.mjs --execute [--only qe-sw-001 ...]
 *
 * Files live at <cache>/<path> where <path> is the Storage path
 * sw/<slug>/<revision>/<manifestSha>/<task>.(mp3|webp). Nothing is ever deleted.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const sha256 = buf => createHash('sha256').update(buf).digest('hex');
const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, ''));
const CACHE_CONTROL = '31536000';

const { values: args } = parseArgs({ options: {
  'dry-run': { type: 'boolean' }, execute: { type: 'boolean' }, only: { type: 'string', multiple: true },
  cache: { type: 'string' }, help: { type: 'boolean' },
}, strict: true });
if (args.help) { console.log('upload-sw-media.mjs [--dry-run | --execute] [--only qe-sw-00N]... [--cache dir]'); process.exit(0); }
if (args.execute && args['dry-run']) throw new Error('--execute and --dry-run are mutually exclusive');
const execute = Boolean(args.execute);
const cache = path.resolve(args.cache || path.join(here, '.cache/sw'));
const only = args.only?.length ? new Set(args.only) : null;
if (only) for (const s of only) if (!/^qe-sw-\d{3}$/.test(s)) throw new Error(`Invalid --only value: ${s}`);

function findFfprobe() {
  const candidates = [];
  try { candidates.push(readJson(path.join(here, 'local.config.json')).ffprobe); } catch { /* optional */ }
  const base = path.join(here, '.cache/ffmpeg');
  if (fs.existsSync(base)) {
    for (const d of fs.readdirSync(base)) candidates.push(path.join(base, d, 'bin', 'ffprobe.exe'), path.join(base, d, 'bin', 'ffprobe'));
  }
  return candidates.find(c => c && fs.existsSync(c)) || 'ffprobe';
}
const ffprobe = findFfprobe();
function probeDuration(file) {
  const r = spawnSync(ffprobe, ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type', '-of', 'json', file],
    { encoding: 'utf8', shell: false, windowsHide: true, timeout: 60000 });
  if (r.error || r.status !== 0) return null;
  const d = JSON.parse(r.stdout);
  return d.streams?.some(s => s.codec_type === 'audio') && Number(d.format?.duration) > 0 ? Number(d.format.duration) : null;
}

// ---- Build the expected set from the two local manifests -------------------
const audioManifest = readJson(path.join(cache, 'sw-examiner-manifest.json'));
const input = readJson(path.join(cache, 'media-input.json'));
const items = [];
for (const [p, a] of Object.entries(audioManifest.assets || {})) {
  items.push({ kind: 'audio', path: p, slug: a.test_slug, task: a.task_slug, manifest: a });
}
for (const pic of input.pictures || []) {
  items.push({ kind: 'image', path: pic.path, slug: pic.test_slug, task: pic.task_slug, manifest: pic });
}
for (const it of items) {
  const ext = it.kind === 'audio' ? 'mp3' : 'webp';
  const m = it.manifest;
  if (it.path !== `sw/${m.test_slug}/${m.revision}/${m.manifest_sha256}/${m.task_slug}.${ext}`) throw new Error(`Path does not match its fingerprints: ${it.path}`);
  it.file = path.resolve(cache, it.path);
  if (!it.file.startsWith(cache + path.sep)) throw new Error('Media path escapes cache directory');
}
const slugs = [...new Set(items.map(i => i.slug))].sort().filter(s => !only || only.has(s));
if (only) for (const s of only) if (!slugs.includes(s)) throw new Error(`No media in manifests for ${s}`);
const selected = items.filter(i => slugs.includes(i.slug)).sort((a, b) => a.path.localeCompare(b.path));

// ---- Verify local files -----------------------------------------------------
let sharp;
async function verify(it) {
  if (!fs.existsSync(it.file)) return { ...it, problem: 'MISSING' };
  const buf = fs.readFileSync(it.file);
  const bytes = buf.length;
  if (!bytes) return { ...it, problem: 'EMPTY' };
  if (it.kind === 'audio') {
    const m = it.manifest;
    if (bytes !== m.bytes) return { ...it, bytes, problem: `size ${bytes} != manifest ${m.bytes}` };
    if (sha256(buf) !== m.sha256) return { ...it, bytes, problem: 'sha256 differs from manifest' };
    const probed = probeDuration(it.file);
    if (probed === null) return { ...it, bytes, problem: 'ffprobe: no valid audio stream' };
    if (Math.abs(probed - m.duration_seconds) > 0.5) return { ...it, bytes, problem: `duration ${probed.toFixed(2)}s != manifest ${m.duration_seconds}s` };
    return { ...it, bytes, duration: probed, mime: 'audio/mpeg' };
  }
  sharp ??= (await import('sharp')).default;
  let meta;
  try { meta = await sharp(buf).metadata(); } catch { return { ...it, bytes, problem: 'not a decodable image' }; }
  if (meta.format !== 'webp') return { ...it, bytes, problem: `format ${meta.format}, expected webp` };
  if (!(meta.width > 0 && meta.height > 0)) return { ...it, bytes, problem: 'no dimensions' };
  return { ...it, bytes, dims: `${meta.width}x${meta.height}`, mime: 'image/webp' };
}
const checked = [];
for (const it of selected) checked.push(await verify(it));
const bad = checked.filter(c => c.problem);

const perSet = slug => {
  const rows = checked.filter(c => c.slug === slug);
  const n = k => rows.filter(r => r.kind === k && !r.problem).length;
  return { set: slug, 'mp3 ok (of 7)': n('audio'), 'webp ok (of 7)': n('image'), problems: rows.filter(r => r.problem).length };
};
console.log(`Mode: ${execute ? 'EXECUTE' : 'DRY RUN (no network, no credentials)'}  cache: ${cache}  ffprobe: ${ffprobe}`);
console.table(slugs.map(perSet));
for (const b of bad) console.log(`  ${b.problem.padEnd(12)} ${b.kind} ${b.task}`);
const okBytes = checked.filter(c => !c.problem).reduce((n, c) => n + c.bytes, 0);
console.log(`Verified ${checked.length - bad.length}/${checked.length} files, ${okBytes} bytes; ${bad.length} problem(s).`);

if (!execute) {
  console.log(`Dry run only. --execute would upload to bucket "media" (upsert, cacheControl ${CACHE_CONTROL}) and upsert media_assets by (bucket,path).`);
  process.exitCode = bad.length ? 1 : 0;
} else {
  if (bad.length) throw new Error('Refusing to upload: fix the problems above first (nothing was written).');
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('Need NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY (use --env-file=.env.local); secrets are never logged');
  if (!url.startsWith('https://')) throw new Error('Supabase URL must use HTTPS');
  const { createClient } = await import('@supabase/supabase-js');
  const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(120000) }) } });
  const must = (res, stage) => {
    if (res.error) throw new Error(`${stage} failed (${res.error.code || res.error.statusCode || res.status || 'remote error'}): ${res.error.message}`);
    return res.data;
  };
  const retry = async (work, n = 3) => {
    let e;
    for (let i = 0; i < n; i++) { try { return await work(); } catch (x) { e = x; await new Promise(r => setTimeout(r, 300 * (i + 1))); } }
    throw e;
  };

  // Cross-check against the DB's own requirement list (exactly what sw_media_ready counts).
  const reqRows = [];
  for (const slug of slugs) {
    reqRows.push(...must(await sb.from('sw_exam_media_requirements').select('revision_id,task_slug,kind,path').like('path', `sw/${slug}/%`), 'Read requirements'));
  }
  const reqByPath = new Map(reqRows.map(r => [r.path, r]));
  const local = new Set(checked.map(c => c.path));
  const missingLocal = reqRows.filter(r => !local.has(r.path)).length;
  const unexpected = checked.filter(c => !reqByPath.has(c.path)).length;
  const kindMismatch = checked.filter(c => reqByPath.get(c.path) && reqByPath.get(c.path).kind !== c.kind).length;
  if (missingLocal || unexpected || kindMismatch) {
    throw new Error(`Local manifests disagree with sw_exam_media_requirements (required but not local ${missingLocal}, local but not required ${unexpected}, kind mismatch ${kindMismatch}); nothing was written`);
  }

  const bucket = sb.storage.from('media');
  let done = 0;
  for (let i = 0; i < checked.length; i += 6) {
    await Promise.all(checked.slice(i, i + 6).map(c => retry(async () => {
      must(await bucket.upload(c.path, fs.readFileSync(c.file), { cacheControl: CACHE_CONTROL, upsert: true, contentType: c.mime }), `Storage upload ${c.task}`);
      const row = {
        bucket: 'media', path: c.path, kind: c.kind, owner_table: 'sw_exam_revisions', owner_id: reqByPath.get(c.path).revision_id,
        bytes: c.bytes, duration_seconds: c.kind === 'audio' ? c.duration : null,
        voice: c.kind === 'audio' ? c.manifest.voice : null,
        generator: c.kind === 'audio' ? c.manifest.generator : 'sw-picture webp',
      };
      must(await sb.from('media_assets').upsert(row, { onConflict: 'bucket,path' }), `Upsert media_assets ${c.task}`);
      done++;
    })));
  }
  console.log(`Uploaded and registered ${done}/${checked.length} files.`);

  // Final readiness, from the same view/function the app uses.
  const revIds = new Map(reqRows.map(r => [r.revision_id, r.path.split('/')[1]]));
  const summary = [];
  for (const [revId, slug] of revIds) {
    const ready = must(await sb.rpc('sw_media_ready', { p_revision_id: revId }), 'sw_media_ready');
    const rows = must(await sb.from('sw_exam_media_requirements').select('kind,ready').eq('revision_id', revId), 'Read readiness');
    summary.push({ set: slug, sw_media_ready: ready,
      'audio ready': `${rows.filter(r => r.kind === 'audio' && r.ready).length}/7`,
      'image ready': `${rows.filter(r => r.kind === 'image' && r.ready).length}/7` });
  }
  console.table(summary.sort((a, b) => a.set.localeCompare(b.set)));
  if (summary.some(s => s.sw_media_ready !== true)) process.exitCode = 1;
}
