#!/usr/bin/env node
// npm run speech: gives every new line in the game and the stories its audio.
// lines → Kokoro (GPU) → Whisper check → Supabase Storage. Lines that already have audio are skipped.
// Needs a Python environment with torch, kokoro, faster-whisper: set AUDIO_PYTHON to its interpreter.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const python = process.env.AUDIO_PYTHON || 'scripts/audio/.cache/audit-20261223/venv/Scripts/python.exe';
const dir = 'scripts/audio/.cache/speech';
fs.mkdirSync(dir, { recursive: true });
const run = (cmd, ...args) => {
  const r = spawnSync(cmd, args, { stdio: 'inherit', env: { ...process.env, PYTHONUTF8: '1' } });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
run('node', '--no-warnings', 'scripts/audio/speech-lines.mts', `${dir}/all.json`);
const base = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/media/`;
const all = JSON.parse(fs.readFileSync(`${dir}/all.json`, 'utf8')), missing = [];
const queue = [...all];
await Promise.all(Array.from({ length: 16 }, async () => {
  for (let j; (j = queue.pop());) if (!(await fetch(base + j.path, { method: 'HEAD' })).ok) missing.push(j);
}));
console.log(`${missing.length} of ${all.length} lines need audio`);
if (missing.length) {
  fs.writeFileSync(`${dir}/jobs.json`, JSON.stringify(missing));
  run(python, 'scripts/audio/synth-gpu.py', `${dir}/jobs.json`, `${dir}/clips`);
  run(python, 'scripts/audio/verify-new.py', `${dir}/jobs.json`, `${dir}/clips`, `${dir}/report.json`);
  run('node', 'scripts/audio/upload-clips.mjs', `${dir}/jobs.json`, `${dir}/clips`, `${dir}/report.json`, ...process.argv.slice(2));
}
