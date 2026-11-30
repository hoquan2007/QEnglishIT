#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inventorySwDrafts } from '../seed-sw.mjs';
import { options, root, config, positive, voiceFor, preflight, confined, manifest, cached, synthesize, encode, hash, save, cli } from './lib.mjs';

export function swMediaJobs(drafts) {
  const pictures = [], examinerAudio = [];
  for (const draft of drafts) {
    const [speaking, writing] = JSON.parse(draft.taskPayload);
    const identity = { test_slug: draft.slug, revision: draft.revision, manifest_sha256: draft.manifestSha256 };
    const base = `sw/${draft.slug}/${draft.revision}/${draft.manifestSha256}`;
    for (const task of [...speaking, ...writing].filter(task => task.image_description)) {
      pictures.push({ ...identity, task_slug: task.slug, path: `${base}/${task.slug}.webp`,
        scene: task.image_description, keywords: task.keywords ?? [],
        image_prompt: `Create an original realistic exam photograph. ${task.image_description} Natural lighting, clearly visible actions and objects, no lettering, logos, watermarks, or recognizable public figures. Keep the requested scene and spatial relationships intact.` });
    }
    const surveyIntro = speaking[4].prompt.match(/^([^.!?]+[.!?])\s+/)?.[1];
    if (!surveyIntro || !speaking.slice(5, 7).every(task =>
      task.prompt.startsWith(surveyIntro) && /^\s+\S/.test(task.prompt.slice(surveyIntro.length)))) {
      throw new Error(`${draft.slug}: survey introduction must be identical in S5–S7`);
    }
    for (let index = 4; index < 11; index++) {
      const task = speaking[index];
      let transcript = task.prompt;
      if (index === 5 || index === 6) transcript = transcript.slice(surveyIntro.length).trim();
      if (index >= 7 && index <= 9) {
        const caller = transcript.match(/(?:^|\n)Caller:\s*([^\n]+)\s*$/);
        if (!caller) throw new Error(`${task.slug}: missing distinct examiner question`);
        transcript = caller[1].trim();
      }
      if (!transcript || transcript.length > 250 || /\|.+\||\*\*/.test(transcript)) throw new Error(`${task.slug}: invalid spoken question`);
      examinerAudio.push({ ...identity, task_slug: task.slug, path: `${base}/${task.slug}.mp3`,
        transcript, playback_count: index === 9 ? 2 : 1, voice_key: 'us' });
    }
  }
  if (pictures.length !== drafts.length * 7 || examinerAudio.length !== drafts.length * 7) throw new Error('Unexpected SW media membership');
  return { pictures, examinerAudio };
}

async function main() {
  const args = options({ prepare: { type: 'boolean' } });
  if (args.help) {
    console.log('tts-sw.mjs [--only qe-sw-NNN] [--output directory] [--prepare] [--config local.config.json] [--limit N]');
    return;
  }
  const drafts = inventorySwDrafts(undefined, args.only).drafts;
  if (!drafts.length) throw new Error('No complete SW drafts');
  const jobs = swMediaJobs(drafts);
  const output = path.resolve(args.output || path.join(root, 'scripts/audio/.cache/sw'));
  save(path.join(output, 'media-input.json'), { version: 1, ...jobs });
  if (args.prepare) {
    console.log(JSON.stringify({ sets: drafts.length, pictures: jobs.pictures.length, examinerAudio: jobs.examinerAudio.length, output }));
    return;
  }
  const cfg = config(args.config);
  const voice = voiceFor(cfg, 'us', 'en-US');
  preflight(cfg);
  const manifestPath = path.join(output, 'sw-examiner-manifest.json');
  const state = manifest(manifestPath, 'sw-examiner');
  let generated = 0, skipped = 0;
  for (const job of jobs.examinerAudio.slice(0, positive(args.limit))) {
    const file = confined(output, job.path);
    const signature = hash(JSON.stringify({ cfg, job, encoder: 'mono24k48k-sw-v1' }));
    if (cached(state.assets[job.path], signature, file)) { skipped++; continue; }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const wav = file + '.raw.wav', temporary = file + '.part.mp3';
    try {
      synthesize(cfg, voice, job.transcript, wav);
      const info = encode(cfg, wav, temporary);
      fs.renameSync(temporary, file);
      state.assets[job.path] = { ...job, signature, sha256: hash(fs.readFileSync(file)), bytes: info.bytes,
        duration_seconds: info.duration, generator: cfg.generator, voice: voice.id, locale: voice.locale,
        voice_license: voice.license, voice_license_url: voice.license_url };
      save(manifestPath, state);
      generated++;
    } finally {
      fs.rmSync(wav, { force: true });
      fs.rmSync(temporary, { force: true });
    }
  }
  console.log(JSON.stringify({ generated, skipped, manifest: manifestPath }));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) cli(main);
