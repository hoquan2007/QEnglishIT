#!/usr/bin/env node
// Turns Poly Haven models (CC0, 1k glTF) into small web GLBs for the city game.
// Usage: node scripts/game/build-props.mjs <dir with <Model>/<Model>.gltf> [only-these-names...]
// boulder_01 and gaming_console go through decimate-props.py first.
// Each prop is reduced to `tris` triangles and `tex` pixels, centred on x/z and stood on y = 0.
import fs from 'node:fs';
import { NodeIO, getBounds } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, flatten, join, prune, meshopt, simplify, textureCompress, weld } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

// name: [triangles, texture size, parts to keep (all when absent), parts to drop]
const PROPS = {
  antique_ceramic_vase_01: [2500, 512], bananas: [1500, 256, /_bunch$/], boombox: [2500, 512], boulder_01: [2600, 1024], brass_vase_01: [2000, 512],
  bronze_shark_statue: [4000, 512], bronze_whale_statue: [3800, 512], Camera_01: [3500, 512, /^Camera_01$/], cannon_01: [8000, 1024], cardboard_box_01: [500, 512],
  carrot_cake: [2200, 512], carved_wooden_elephant: [2700, 512], CashRegister_01: [4000, 512], cement_bag: [844, 512], classic_laptop: [3500, 512], CoffeeCart_01: [11000, 1024],
  concrete_road_barrier: [1300, 512], croissant: [280, 256], dutch_ship_large_01: [42000, 1024], dutch_ship_medium: [12000, 512], fancy_picture_frame_01: [938, 512], fancy_picture_frame_02: [2600, 512],
  fire_hydrant: [4000, 512, null, /aged/], food_apple_01: [320, 256], food_avocado_01: [320, 256], food_lime_01: [320, 256], food_pomegranate_01: [420, 256], lemon: [320, 256], yellow_onion: [420, 256],
  football: [700, 256, /_inflated$/], gaming_console: [2000, 512], gothic_statue: [8000, 1024], hamburger_buns: [240, 256, /_01$/], hand_truck: [3000, 512], horse_head: [4000, 512], horse_statue_01: [16000, 1024],
  kite_shield: [2500, 512], lateral_sea_marker: [4000, 512], life_jacket: [2200, 512], lifebuoy: [2200, 512], lion_head: [8000, 512], marble_bust_01: [7000, 512], metal_trash_can: [2500, 512, null, /rust|_lid/],
  modern_arm_chair_01: [3000, 512], ocean_buoy: [4000, 512], outdoor_table_chair_set_01: [3600, 512], planter_box_01: [1500, 512], plastic_crate_02: [2400, 512], plastic_monobloc_chair_01: [1800, 512],
  portable_generator: [6000, 512], potted_plant_01: [16000, 512], potted_plant_02: [12000, 512], SchoolChair_01: [2200, 512], SchoolDesk_01: [1800, 512], sofa_03: [5000, 1024], standing_chalkboard_01: [1200, 512],
  strawberry_chocolate_cake: [3000, 512], street_lamp_01: [1800, 512], Television_01: [1900, 512], television_02: [2300, 512], tool_cart: [6000, 512], treasure_chest: [8000, 512],
  vintage_grandfather_clock_01: [6000, 512], vintage_suitcase: [5000, 512], wicker_basket_01: [900, 512], wine_barrel_01: [2000, 512], wooden_crate_01: [2000, 512], wooden_display_shelves_01: [3000, 512], wooden_picnic_table: [3600, 512],
};

const [src, ...only] = process.argv.slice(2), out = 'public/game/props';
if (!src) throw new Error('Usage: build-props.mjs <dir>');
await MeshoptEncoder.ready; await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
fs.mkdirSync(out, { recursive: true });
const count = (doc) => doc.getRoot().listMeshes().reduce((n, m) => n + m.listPrimitives().reduce((k, p) => k + (p.getIndices()?.getCount() ?? p.getAttribute('POSITION').getCount()) / 3, 0), 0);
let total = 0;
for (const [name, [tris, tex, keep, drop]] of Object.entries(PROPS)) {
  if (only.length && !only.includes(name)) continue;
  const doc = await io.read(`${src}/${name}/${name}.gltf`), root = doc.getRoot(), scene = root.listScenes()[0];
  for (const n of scene.listChildren()) if ((keep && !keep.test(n.getName())) || drop?.test(n.getName()) || !n.getMesh() && !n.listChildren().length) n.dispose();
  for (const a of root.listAnimations()) a.dispose();
  for (const s of root.listSkins()) s.dispose();
  for (const m of root.listMeshes()) for (const p of m.listPrimitives()) for (const t of p.listTargets()) p.removeTarget(t); // props do not deform
  // Tiny props do not need relief: colour alone is enough at that size.
  for (const m of root.listMaterials()) if (tex <= 256) m.setNormalTexture(null).setMetallicRoughnessTexture(null).setOcclusionTexture(null).setRoughnessFactor(0.5).setMetallicFactor(0);
  await doc.transform(prune(), dedup(), flatten(), join(), weld());
  const before = count(doc);
  if (before > tris) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: tris / before, error: 0.02 }));
  const b = getBounds(scene), mid = [-(b.min[0] + b.max[0]) / 2, -b.min[1], -(b.min[2] + b.max[2]) / 2];
  for (const n of scene.listChildren()) { const t = n.getTranslation(); n.setTranslation([t[0] + mid[0], t[1] + mid[1], t[2] + mid[2]]); }
  await doc.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80, resize: [tex, tex] }), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const file = `${out}/${name.toLowerCase()}.glb`;
  await io.write(file, doc);
  const kb = Math.round(fs.statSync(file).size / 1024); total += kb;
  console.log(name.toLowerCase(), `${Math.round(before)}→${Math.round(count(doc))}`, `${kb} KB`, b.max.map((v, i) => +(v - b.min[i]).toFixed(2)).join('x'));
}
console.log('total', total, 'KB');
