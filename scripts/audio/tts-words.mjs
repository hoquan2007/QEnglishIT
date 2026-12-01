#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { options, root, config, positive, voiceFor, preflight, json, wordMediaName, confined, manifest, cached, synthesize, validateWav, run, encode, hash, save, cli } from './lib.mjs';

cli(async () => {
  const args = options({ dialect: { type: 'string', default: 'both' }, 'kokoro-batch': { type: 'boolean' } });
  if (args.help) { console.log('tts-words.mjs --config <file> [--input headwords.json] [--dialect us|uk|both] [--only lemma] [--limit N] [--output directory] [--kokoro-batch]'); return; }
  const cfg = config(args.config);
  const limit = positive(args.limit);
  const dialects = args.dialect === 'both' ? ['us', 'uk'] : [args.dialect];
  if (dialects.some(d => !['us', 'uk'].includes(d))) throw new Error('dialect must be us, uk or both');
  for (const d of dialects) voiceFor(cfg, d, d === 'us' ? 'en-US' : 'en-GB');
  const input = json(args.input || path.join(root, 'content/vocab/headwords.json'));
  if (!Array.isArray(input) || !input.length) throw new Error('Expected nonempty headword array');
  const words = [...new Set(input.map(w => w.lemma))].filter(w => !args.only || w === args.only).slice(0, limit);
  if (!words.length) throw new Error('No matching headwords');
  preflight(cfg);
  const output = path.resolve(args.output || path.join(root, 'scripts/audio/.cache/media'));
  const manifestPath = path.join(output, 'words-manifest.json');
  const state = manifest(manifestPath, 'words');
  let batchArgs, backendHashes;
  if (args['kokoro-batch']) {
    const [adapter, modelFlag, model, voicesFlag, voices, voiceFlag, voiceTemplate, outputFlag, outputTemplate] = cfg.args;
    if (cfg.args.length !== 9 || path.resolve(adapter) !== path.resolve(root, 'scripts/audio/kokoro-wav.py') || modelFlag !== '--model' || voicesFlag !== '--voices' || voiceFlag !== '--voice' || voiceTemplate !== '{voice}' || outputFlag !== '--output' || outputTemplate !== '{output}') throw new Error('Batch mode requires the standard Kokoro adapter configuration');
    batchArgs = [adapter, '--model', model, '--voices', voices, '--batch'];
    backendHashes = [adapter, model, voices].map(file => hash(fs.readFileSync(file)));
  }
  let generated = 0, skipped = 0;
  const pending = [];
  for (const word of words) for (const dialect of dialects) {
    const voice = voiceFor(cfg, dialect);
    const relative = `words/${dialect}/${wordMediaName(word)}.mp3`;
    const file = confined(output, relative);
    const signature = hash(JSON.stringify({ cfg, word, dialect, encoder: 'mono-24k-48kbps-trim-v1', ...(backendHashes && { backendHashes }) }));
    if (cached(state.assets[relative], signature, file)) { skipped++; continue; }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const wav = file + '.raw.wav', temporary = file + '.part.mp3';
    pending.push({ word, dialect, voice, relative, file, signature, wav, temporary });
  }
  const chunkSize = batchArgs ? 32 : 1;
  for (let offset = 0; offset < pending.length; offset += chunkSize) {
    const chunk = pending.slice(offset, offset + chunkSize);
    try {
      if (batchArgs) {
        for (const job of chunk) fs.rmSync(job.wav, { force: true });
        run(cfg.command, batchArgs, JSON.stringify(chunk.map(job => ({ text: job.word, voice: job.voice.id, output: job.wav }))), (cfg.timeout_ms ?? 120000) * chunk.length);
      } else {
        const job = chunk[0];
        synthesize(cfg, job.voice, job.word, job.wav);
      }
      for (const { word, dialect, voice, relative, file, signature, wav, temporary } of chunk) {
        validateWav(wav);
        const info = encode(cfg, wav, temporary, true);
        fs.renameSync(temporary, file);
        state.assets[relative] = { path: relative, sha256: hash(fs.readFileSync(file)), signature, bytes: info.bytes,
          duration_seconds: info.duration, voice: voice.id, locale: voice.locale, generator: cfg.generator,
          voice_license: voice.license, voice_license_url: voice.license_url, lemma: word, dialect,
          owner_table: 'vocab_words', owner_key: { lemma: word }, url_field: `audio_${dialect}_url` };
        save(manifestPath, state); // completed files survive interrupted later runs
        generated++;
      }
      if (batchArgs) console.log(`Generated ${generated}/${pending.length} word audio files`);
    } finally {
      for (const { wav, temporary } of chunk) {
        fs.rmSync(wav, { force: true });
        fs.rmSync(temporary, { force: true });
      }
    }
  }
  console.log(JSON.stringify({ generated, skipped, manifest: manifestPath }));
});
