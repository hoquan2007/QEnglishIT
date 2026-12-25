#!/usr/bin/env node
// Packs the Blender-exported avatars and motion clips into small web GLBs.
// Source: Microsoft Rocketbox (MIT), https://github.com/microsoft/Microsoft-Rocketbox
// Steps: convert-avatars.py + convert-animations.py (Blender bpy) → this script → public/game/.
// Usage: node scripts/game/build-assets.mjs <work-dir with glb_raw/ and anim_raw/>
import fs from 'node:fs';
import path from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, meshopt, textureCompress, resample, quantize } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

const work = process.argv[2], out = 'public/game';
if (!work) throw new Error('Usage: build-assets.mjs <work-dir>');
await MeshoptEncoder.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
fs.mkdirSync(`${out}/people`, { recursive: true });

// Bones that carry facial motion are skipped: faces are driven by blend shapes instead.
const FACE = /Eye|Jaw|Lip|Tongue|Mouth|Masseter|Caninus|Cheek|Nose/;

for (const file of fs.readdirSync(`${work}/glb_raw`)) {
  const target = `${out}/people/${file.toLowerCase()}`;
  if (fs.existsSync(target)) continue;
  const doc = await io.read(`${work}/glb_raw/${file}`);
  for (const m of doc.getRoot().listMaterials()) {
    if (m.getName() === 'opacity') m.setAlphaMode('MASK').setAlphaCutoff(0.4).setDoubleSided(true);
  }
  await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 78 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(target, doc);
  console.log(path.basename(target), Math.round(fs.statSync(target).size / 1024) + ' KB');
}

// Animals: convert-animals.py writes animal_raw/.
fs.mkdirSync(`${out}/animals`, { recursive: true });
for (const file of fs.existsSync(`${work}/animal_raw`) ? fs.readdirSync(`${work}/animal_raw`) : []) {
  const target = `${out}/animals/${file.toLowerCase()}`, doc = await io.read(`${work}/animal_raw/${file}`);
  await doc.transform(dedup(), prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80 }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(target, doc);
  console.log(path.basename(target), Math.round(fs.statSync(target).size / 1024) + ' KB');
}

for (const sex of fs.existsSync(`${work}/anim_raw`) ? ['f', 'm'] : []) {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene('rig'), nodes = new Map();
  const speeds = {};
  for (const file of fs.readdirSync(`${work}/anim_raw`).filter(f => f.startsWith(sex + '_')).sort()) {
    const src = await io.read(`${work}/anim_raw/${file}`);
    const anim = src.getRoot().listAnimations().sort((a, b) => b.listChannels().length - a.listChannels().length)[0];
    const name = file.slice(2, -4), clip = doc.createAnimation(name);
    for (const ch of anim.listChannels()) {
      const bone = ch.getTargetNode().getName(), prop = ch.getTargetPath();
      if (!bone.startsWith('Bip01') || /Footsteps|Nub/.test(bone) || FACE.test(bone)) continue;
      const isRoot = bone === 'Bip01';
      if (prop === 'scale' || (prop === 'translation' && !isRoot)) continue;
      if (!nodes.has(bone)) { const n = doc.createNode(bone); nodes.set(bone, n); scene.addChild(n); }
      const input = ch.getSampler().getInput(), output = ch.getSampler().getOutput();
      const times = input.getArray().slice(), values = output.getArray().slice();
      if (isRoot && prop === 'translation') {
        const n = output.getCount(), dur = times.at(-1) - times[0];
        const drift = [values[(n - 1) * 3] - values[0], values[(n - 1) * 3 + 2] - values[2]];
        const moving = /walk|run/.test(name);
        if (moving) speeds[name] = +(Math.hypot(...drift) / dur).toFixed(3);
        const x0 = values[0], z0 = values[2];
        for (let i = 0; i < n; i++) { // keep the sway, remove the travel
          const k = moving && dur ? (times[i] - times[0]) / dur : 0;
          values[i * 3] -= x0 + drift[0] * k; values[i * 3 + 2] -= z0 + drift[1] * k;
        }
      }
      const t0 = times[0]; for (let i = 0; i < times.length; i++) times[i] -= t0;
      const s = doc.createAnimationSampler().setInterpolation(ch.getSampler().getInterpolation())
        .setInput(doc.createAccessor().setType('SCALAR').setArray(times).setBuffer(buffer))
        .setOutput(doc.createAccessor().setType(output.getType()).setArray(values).setBuffer(buffer));
      clip.addSampler(s).addChannel(doc.createAnimationChannel().setTargetNode(nodes.get(bone)).setTargetPath(prop).setSampler(s));
    }
  }
  scene.setExtras({ speeds });
  await doc.transform(resample({ tolerance: 1e-3 }), dedup(), prune({ keepLeaves: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const target = `${out}/motion-${sex}.glb`;
  await io.write(target, doc);
  console.log(target, Math.round(fs.statSync(target).size / 1024) + ' KB', speeds, doc.getRoot().listAnimations().map(a => a.getName()).join(' '));
}
