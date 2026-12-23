#!/usr/bin/env node
// Shrinks trees exported from EZ-Tree (MIT, https://github.com/dgreenheck/ez-tree) for instanced drawing.
// Usage: node scripts/game/build-trees.mjs <dir with out_*.glb>
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, textureCompress } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync('public/game/trees', { recursive: true });
for (const f of fs.readdirSync(process.argv[2]).filter(f => /^out_.*\.glb$/.test(f))) {
  const doc = await io.read(`${process.argv[2]}/${f}`);
  await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80, resize: [512, 512] }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const out = `public/game/trees/${f.slice(4)}`;
  await io.write(out, doc);
  console.log(out, Math.round(fs.statSync(out).size / 1024) + ' KB');
}
