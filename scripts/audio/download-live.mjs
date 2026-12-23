#!/usr/bin/env node
// Downloads every live audio file named in an inventory, so checks run on what learners actually hear.
// Usage: node scripts/audio/download-live.mjs <inventory.json> <directory>
import fs from 'node:fs';
import path from 'node:path';
import { SITE } from '../db.mjs';

const [inventoryPath, dir] = process.argv.slice(2);
if (!inventoryPath || !dir) throw new Error('Usage: download-live.mjs <inventory.json> <directory>');
const d = JSON.parse(fs.readFileSync(inventoryPath, 'utf8'));
const MARK = '/media/';
const urls = new Set();
for (const w of d.words) for (const f of ['audio_us_url', 'audio_uk_url']) if (w[f]) urls.add(w[f]);
for (const k of ['groups', 'lessons', 'pron', 'phrases']) for (const r of d[k]) if (r.audio_url) urls.add(r.audio_url);
const queue = [...urls], failures = [];
let done = 0, bytes = 0;
async function worker() {
  for (let url; (url = queue.pop());) {
    const at = url.indexOf(MARK);
    const rel = at < 0 ? `external/${Buffer.from(url).toString('hex').slice(-80)}` : decodeURIComponent(url.slice(at + MARK.length)).split('?')[0];
    const file = path.resolve(dir, rel);
    if (!file.startsWith(path.resolve(dir) + path.sep)) { failures.push({ url, error: 'unsafe path' }); continue; }
    if (fs.existsSync(file) && fs.statSync(file).size > 0) { done++; continue; }
    let error;
    for (let n = 0; n < 3; n++) {
      try {
        const res = await fetch(new URL(url, SITE), { signal: AbortSignal.timeout(60000) });
        if (!res.ok) { error = `HTTP ${res.status}`; if (res.status < 500 && res.status !== 429) break; continue; }
        const body = Buffer.from(await res.arrayBuffer());
        fs.mkdirSync(path.dirname(file), { recursive: true });
        fs.writeFileSync(file, body);
        bytes += body.length; error = undefined; break;
      } catch (e) { error = e.message; }
    }
    if (error) failures.push({ url, error }); else done++;
  }
}
await Promise.all(Array.from({ length: 24 }, worker));
fs.writeFileSync(path.join(dir, 'download-failures.json'), JSON.stringify(failures, null, 1));
console.log(JSON.stringify({ urls: urls.size, done, bytes, failures: failures.length, sample: failures.slice(0, 5) }));
