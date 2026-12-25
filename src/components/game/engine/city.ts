import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { PLACES } from "@/lib/game/data";
import type { DistrictId } from "@/lib/game/types";
import { Batch, Colliders, metricBox } from "./batch";
import { BLOCKS, COUNTER_Z, CURB, HALF_BLOCK, PITCH, SHOPS, isCentre, type ShopPlan } from "./layout";
import { panelTexture, type Materials } from "./materials";
import { instances, placeProps } from "./props";

/** One district: always-visible shells, plus small things that are only drawn when the player is close. */
export type Chunk = { id: DistrictId; x: number; z: number; hx: number; hz: number; root: THREE.Group; detail: THREE.Group; b: Batch; inner: Batch; trees: TreeSpot[]; placed: boolean };
export type TreeSpot = [x: number, z: number, size: number, kind: 0 | 1 | 2];
export type City = { colliders: Colliders; lamps: THREE.Vector3[]; water: THREE.Object3D; chunks: Chunk[] };

/** Small seeded random so the city is identical on every visit. */
export function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const FLOOR = 3.4, GROUND = 4.1;
const ROADS_X = [-175, -105, -35, 35, 105], ROADS_Z = [-175, -105, -35, 35, 105];
/** Centre and half-size of each district, for hiding what is far away. */
const AREAS: [DistrictId, number, number, number, number][] = [["center", 0, 0, 105, 105], ["oldtown", 0, -140, 105, 35], ["campus", -140, -35, 35, 140], ["airport", 170, -35, 65, 140], ["beach", 0, 165, 180, 55]];

export function buildCity(scene: THREE.Scene, m: Materials, rich: boolean, more: (chunks: Record<DistrictId, Chunk>, lamps: THREE.Vector3[]) => void): City {
  const rnd = seeded(20261), lamps: THREE.Vector3[] = [], colliders = new Colliders();
  const chunks = AREAS.map(([id, x, z, hx, hz]): Chunk => {
    const root = new THREE.Group(), detail = new THREE.Group();
    root.add(detail);
    scene.add(root);
    return { id, x, z, hx, hz, root, detail, b: new Batch(), inner: new Batch(), trees: [], placed: false };
  });
  const by = Object.fromEntries(chunks.map((c) => [c.id, c])) as Record<DistrictId, Chunk>;
  const home = (i: number, j: number) => (isCentre(i, j) ? by.center : i === -2 ? by.campus : i === 2 ? by.airport : by.oldtown);

  roads(by.center.b, m);
  // The centre first and column by column: that keeps the look its towers have always had.
  for (const [i, j] of [...BLOCKS].sort((p, q) => Number(isCentre(q[0], q[1])) - Number(isCentre(p[0], p[1])) || p[0] - q[0] || p[1] - q[1])) {
    const c = home(i, j), b = c.b, cx = i * PITCH, cz = j * PITCH, old = c.id === "oldtown";
    b.at(cx, 0, cz); c.inner.at(cx, 0, cz);
    b.box(m.curb, HALF_BLOCK * 2, CURB - 0.01, HALF_BLOCK * 2, 0, 0, 0);
    b.add(old ? m.cobble : m.pavement, metricBox(HALF_BLOCK * 2 - 0.4, 0.01, HALF_BLOCK * 2 - 0.4, old ? 2.4 : 3), 0, CURB - 0.005, 0);
    for (const side of [0, 1, 2, 3]) for (const k of [-18, 0, 18]) {
      if (i === 2 && side === 1) continue; // airfield fence
      const along = k + (side % 2 ? 4 : -4), edge = HALF_BLOCK - 0.7;
      const [lx, lz] = side === 0 ? [along, edge] : side === 1 ? [edge, along] : side === 2 ? [along, -edge] : [-edge, along];
      if (old) { b.prop("street_lamp_01", lx, CURB, lz, (side * Math.PI) / 2, 1.05); b.block(0.3, 3, 0.3, lx, 0, lz); }
      else streetLamp(b, m, lx, lz, (side * Math.PI) / 2);
      lamps.push(new THREE.Vector3(cx + lx, old ? 3.9 : 4.6, cz + lz));
    }
    if (i === 0 && j === 0) {
      park(b, m);
      for (const k of [-19, -10.5, 10.5, 19]) for (const [x, z, rot] of [[2.7, k, -Math.PI / 2], [k, -2.7, 0]]) {
        streetLamp(b, m, x, z, rot);
        lamps.push(new THREE.Vector3(x, 4.6, z));
      }
    } else if (isCentre(i, j)) blockTowers(b, m, i, j, rnd);
    // Street trees, clear of shop doors and lamps
    if (!(i === 0 && j === -2)) for (const k of [-13, 9, 23]) {
      if (!rich && k === 23) continue;
      const e = HALF_BLOCK - 0.9;
      for (const [x, z] of [[k, e], [k, -e], [e, k], [-e, k]]) if (!(i === 2 && x === e) && !(i === 2 && j === -1 && x === -e)) c.trees.push([cx + x, cz + z, 0.62, 2]);
    }
  }
  parkTrees(by.center, rnd, rich);
  skyline(by.center.b, m, rnd);
  for (const s of SHOPS) if (!s.h) shop(by[PLACES.find((p) => p.id === s.id)!.district], m, s, rnd);
  more(by, lamps);

  const flatOnes = new Set<THREE.Material>([m.asphalt, m.pavement, m.grass, m.path, m.paint, m.paintYellow, m.ceilingLight, m.cobble, m.sand, m.track, m.trackBlue]);
  for (const c of chunks) {
    c.b.build(c.root, flatOnes);
    c.inner.build(c.detail, flatOnes);
    colliders.push(...c.b.colliders, ...c.inner.colliders, ...c.trees.map(([x, z]) => ({ x0: x - 0.22, x1: x + 0.22, y0: 0, y1: 3, z0: z - 0.22, z1: z + 0.22 })));
  }
  return { colliders, lamps, water: fountain(by.center.root, m), chunks };
}

/** Metres from a point to the edge of a district; 0 inside it. */
export const chunkDistance = (c: Chunk, x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x - c.x) - c.hx), Math.max(0, Math.abs(z - c.z) - c.hz));

/** Loads what a district needs beyond its shells: trees and scanned props. */
export async function fillChunk(c: Chunk, alive: () => boolean) {
  c.placed = true;
  for (const [name, at] of c.inner.props) c.b.props.set(name, [...(c.b.props.get(name) ?? []), ...at]);
  await Promise.all([trees(c, alive), placeProps(c.detail, c.b.props, alive)]);
}

function roads(b: Batch, m: Materials) {
  b.at(0, 0, 0).add(m.asphalt, metricBox(360, 0.02, 300, 5), -9, -0.01, -39);
  const line = (w: number, d: number, x: number, z: number, mat: THREE.Material) => b.add(mat, new THREE.PlaneGeometry(w, d), x, 0.012, z, 0, -Math.PI / 2);
  const off = (t: number, list: number[]) => list.every((q) => Math.abs(t - q) >= 9);
  for (const r of ROADS_X) for (let t = -182; t <= 100; t += 5) if (off(t, ROADS_Z)) line(0.16, 2.4, r, t, m.paintYellow);
  for (const r of ROADS_Z) for (let t = -182; t <= 168; t += 5) if (off(t, ROADS_X)) line(2.4, 0.16, t, r, m.paintYellow);
  for (const x of ROADS_X) for (const z of ROADS_Z) for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
    line(0.55, 2.6, x + i * 1.15, z + s * 7.6, m.paint);
    line(2.6, 0.55, x + s * 7.6, z + i * 1.15, m.paint);
  }
}

export function streetLamp(b: Batch, m: Materials, x: number, z: number, rot: number) {
  b.cyl(m.metal, 0.09, 4.7, x, CURB, z, 0.06, 8);
  b.cyl(m.metal, 0.17, 0.5, x, CURB, z, 0.12, 8);
  const dx = Math.sin(rot) * 0.7, dz = Math.cos(rot) * 0.7;
  b.add(m.metal, new THREE.BoxGeometry(0.07, 0.07, 1.5), x + dx, 4.8, z + dz, rot);
  b.add(m.streetLamp, new THREE.BoxGeometry(0.26, 0.09, 0.6), x + dx * 1.7, 4.73, z + dz * 1.7, rot);
  b.block(0.24, 3, 0.24, x, 0, z);
}

export function tower(b: Batch, m: Materials, x: number, z: number, w: number, d: number, floors: number, style: number, y = 0) {
  const h = floors * FLOOR;
  const mat = m.facades[style % m.facades.length];
  // One texture tile covers 4 windows (12.8 m) by 4 floors.
  const g = metricBox(w, h, d, 12.8, FLOOR * 4);
  b.add(mat, g, x, y + h / 2, z);
  b.box(m.roof, w + 0.3, 0.5, d + 0.3, x, y + h, z);
  b.box(m.metal, 2.2, 1.3, 1.6, x + w * 0.2, y + h + 0.5, z - d * 0.15);
  b.box(m.curb, 1.6, 2.2, 1.6, x - w * 0.25, y + h + 0.5, z + d * 0.1);
}

function blockTowers(b: Batch, m: Materials, bx: number, bz: number, rnd: () => number) {
  const place = (x: number, z: number, w: number, d: number, tall: number) => {
    const style = Math.floor(rnd() * m.facades.length), floors = Math.round(tall * (0.6 + rnd() * 0.8));
    b.box(m.marble, w + 0.1, 3.6, d + 0.1, x, CURB, z, { solid: true, tile: 4 });
    b.box(m.black, w * 0.86, 2.4, d + 0.24, x, CURB + 0.4, z);
    b.box(m.black, w + 0.24, 2.4, d * 0.86, x, CURB + 0.4, z);
    tower(b, m, x, z, w, d, floors, style, 3.6 + CURB);
  };
  if (bx !== 0 && bz !== 0) {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) place(sx * 13, sz * 13, 21 + rnd() * 2, 21 + rnd() * 2, 6);
    return;
  }
  // Blocks with shops: fill the lot behind them.
  if (bx === 0) for (const sx of [-1, 1]) place(sx * 13, bz * 11, 22, 24, 9);
  else for (const sz of [-1, 1]) place(bx * 11, sz * 13, 24, 22, 9);
}

/** Steep tiled roof over a rectangle. The ridge follows the long side. */
export function gable(b: Batch, m: Materials, x: number, y: number, z: number, w: number, d: number, rise: number, wall: THREE.Material = m.plaster) {
  const long = w >= d, L = (long ? w : d) + 0.7, S = (long ? d : w) + 1.3, slope = Math.hypot(S / 2, rise), tile = 2.6;
  const geo = (points: number[][], uv: number[][]) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(points.flat(), 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv.flat(), 2));
    g.computeVertexNormals();
    return g;
  };
  const ry = long ? 0 : Math.PI / 2;
  for (const s of [1, -1]) {
    const A = [-L / 2 * s, 0, (S / 2) * s], B = [(L / 2) * s, 0, (S / 2) * s], C = [(L / 2) * s, rise, 0], D = [(-L / 2) * s, rise, 0], u = L / tile, v = slope / tile;
    b.add(m.rooftile, geo([A, B, C, A, C, D], [[0, 0], [u, 0], [u, v], [0, 0], [u, v], [0, v]]), x, y, z, ry);
    const e = (L / 2 - 0.35) * s, h = S / 2 - 0.65;
    b.add(wall, geo([[e, 0, h * s], [e, 0, -h * s], [e, rise * (h / (S / 2)), 0]], [[0, 0], [h / 1.2, 0], [h / 2.4, rise / 2.5]]), x, y, z, ry);
  }
  b.box(m.curb, w + 0.9, 0.22, d + 0.9, x, y - 0.16, z);
}

/** Small town house with shutters and a tiled roof. */
export function oldHouse(b: Batch, m: Materials, x: number, z: number, w: number, d: number, floors: number, style: number) {
  const h = floors * FLOOR, mat = m.oldFacades[Math.abs(style) % m.oldFacades.length];
  b.box(m.sandstone, w + 0.16, 1, d + 0.16, x, CURB, z, { solid: true, tile: 2 });
  b.add(mat, metricBox(w, h, d, 12.8, FLOOR * 4), x, CURB + 0.6 + h / 2, z);
  b.block(w, h, d, x, CURB, z);
  gable(b, m, x, CURB + 0.6 + h, z, w, d, Math.min(w, d) * 0.3, mat);
  b.box(m.brick, 1, 2.6, 1, x + w * 0.25, CURB + h + 1.6, z + d * 0.12, { tile: 2 });
}

/** Far buildings outside the walkable area, in two rows. */
function skyline(b: Batch, m: Materials, rnd: () => number) {
  b.at(0, 0, 0);
  for (let t = -238; t <= 150; t += 28) {
    const n = m.facades.length;
    tower(b, m, t, -203, 24, 24, 5 + Math.floor(rnd() * 10), Math.floor(rnd() * n));
    tower(b, m, t + 9, -240, 26, 24, 12 + Math.floor(rnd() * 16), Math.floor(rnd() * n));
    if (t < 95) {
      tower(b, m, -203, t, 24, 24, 5 + Math.floor(rnd() * 10), Math.floor(rnd() * n));
      tower(b, m, -240, t + 9, 24, 26, 12 + Math.floor(rnd() * 16), Math.floor(rnd() * n));
    }
  }
  b.box(m.pavement, 360, CURB, 8, -9, 0, -185, { tile: 3 });
  b.box(m.pavement, 8, CURB, 296, -185, 0, -37, { tile: 3 });
}

function park(b: Batch, m: Materials) {
  const g = CURB + 0.02;
  b.add(m.grass, metricBox(48, 0.02, 48, 5), 0, g, 0);
  b.add(m.path, metricBox(4, 0.02, 48, 2.5), 0, g + 0.012, 0);
  b.add(m.path, metricBox(48, 0.02, 4, 2.5), 0, g + 0.014, 0);
  b.add(m.path, new THREE.CylinderGeometry(7.6, 7.6, 0.02, 48), 0, g + 0.016, 0);
  // Fountain
  b.add(m.marble, new THREE.CylinderGeometry(3.2, 3.4, 0.6, 40, 1, true), 0, g + 0.3, 0);
  b.add(m.marble, new THREE.TorusGeometry(3.2, 0.16, 10, 48), 0, g + 0.6, 0, 0, Math.PI / 2);
  b.cyl(m.marble, 0.45, 1.5, 0, g, 0, 0.3);
  b.cyl(m.marble, 0.3, 0.25, 0, g + 1.45, 0, 1.25, 28);
  b.block(5.6, 1, 5.6, 0, 0, 0);
  const bench = (x: number, z: number, rot: number) => {
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let i = 0; i < 3; i++) b.box(m.darkWood, 1.8, 0.05, 0.13, x + s * (i * 0.16 - 0.16), g + 0.44, z + c * (i * 0.16 - 0.16), { ry: rot });
    for (let i = 0; i < 2; i++) b.box(m.darkWood, 1.8, 0.13, 0.05, x - s * 0.27, g + 0.62 + i * 0.19, z - c * 0.27, { ry: rot });
    for (const k of [-0.75, 0.75]) b.box(m.metal, 0.06, 0.95, 0.5, x + c * k, g, z - s * k, { ry: rot });
    b.block(Math.abs(c) * 1.8 + Math.abs(s) * 0.5, 0.6, Math.abs(s) * 1.8 + Math.abs(c) * 0.5, x, 0, z);
  };
  for (const s of [-1, 1]) {
    bench(3.4, s * 15, -Math.PI / 2); bench(-3.4, s * 17, Math.PI / 2);
    bench(s * 14, 3.4, Math.PI); bench(s * 17, -3.4, 0);
  }
  // Flower beds
  for (const [x, z] of [[9, 9], [-9, 9], [9, -9], [-9, -9]]) {
    b.cyl(m.soil, 2.1, 0.12, x, g, z, 2, 24);
    for (let i = 0; i < 46; i++) {
      const a = i * 2.4, r = Math.sqrt(i / 46) * 1.85;
      b.add(m.leaf, new THREE.SphereGeometry(0.13, 6, 4), x + Math.cos(a) * r, g + 0.2, z + Math.sin(a) * r);
      b.add(m.flower[i % 4], new THREE.SphereGeometry(0.085, 6, 5), x + Math.cos(a) * r, g + 0.38, z + Math.sin(a) * r);
    }
  }
  // Hedges around the lawn, open at the paths
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    b.box(m.hedge, 19, 0.75, 0.7, k * 13.5, CURB, s * 23.6, { solid: true, tile: 1.2 });
    b.box(m.hedge, 0.7, 0.75, 19, s * 23.6, CURB, k * 13.5, { solid: true, tile: 1.2 });
  }
}

function fountain(root: THREE.Object3D, m: Materials) {
  const g = new THREE.Group();
  const pool = new THREE.Mesh(new THREE.CircleGeometry(3.15, 40).rotateX(-Math.PI / 2), m.water);
  pool.position.y = 0.55;
  const drops = new THREE.Points(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(360 * 3), 3)),
    new THREE.PointsMaterial({ color: "#e6f6ff", size: 0.07, transparent: true, opacity: 0.8, depthWrite: false }),
  );
  drops.name = "drops";
  drops.frustumCulled = false;
  g.add(pool, drops);
  root.add(g);
  return g;
}

function parkTrees(c: Chunk, rnd: () => number, rich: boolean) {
  const spots: number[][] = [];
  for (let i = 0; i < 200 && spots.length < (rich ? 34 : 20); i++) {
    const x = (rnd() - 0.5) * 44, z = (rnd() - 0.5) * 44;
    if (Math.abs(x) < 4.5 || Math.abs(z) < 4.5 || Math.hypot(x, z) < 9.5) continue;
    if (Math.hypot(Math.abs(x) - 9, Math.abs(z) - 9) < 3.4 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 4)) continue;
    spots.push([x, z]);
    c.trees.push([x, z, 0.9 + rnd() * 0.45, (spots.length % 3) as 0 | 1 | 2]);
  }
}

let kinds: Promise<THREE.Group[]> | undefined;
async function trees(c: Chunk, alive: () => boolean) {
  if (!c.trees.length) return;
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  kinds ??= Promise.all((["oak", "ash", "aspen"] as const).map((n) => loader.loadAsync(`/game/trees/${n}.glb`).then((g) => {
    g.scene.updateMatrixWorld(true);
    g.scene.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (!mat) return;
      mat.roughness = 0.9; mat.metalness = 0;
      if (mat.name === "leaves") { mat.color.multiply(new THREE.Color(n === "aspen" ? "#c9d86a" : "#d8d07a")); mat.alphaTest = 0.45; mat.transparent = false; mat.side = THREE.DoubleSide; }
    });
    return g.scene;
  })));
  const models = await kinds.catch((e) => { kinds = undefined; throw e; });
  if (!alive()) return;
  const rnd = seeded(77 + Math.round(c.x) + 999), up = new THREE.Vector3(0, 1, 0);
  models.forEach((scene, k) => {
    const at = c.trees.filter((t) => t[3] === k).map(([x, z, size]) => {
      const street = size === 0.62, s = (street ? 0.105 * 0.95 : 0.125 * size) * (0.9 + rnd() * 0.2);
      return new THREE.Matrix4().compose(new THREE.Vector3(x, CURB, z), new THREE.Quaternion().setFromAxisAngle(up, rnd() * 6.28), new THREE.Vector3(s, s, s));
    });
    if (at.length) instances(c.detail, scene, at, PITCH);
  });
}

// ─── Shops ──────────────────────────────────────────────────────────────

function shop(c: Chunk, m: Materials, s: ShopPlan, rnd: () => number) {
  const { b, root } = c, info = PLACES.find((p) => p.id === s.id)!;
  const { w, d } = s, y = CURB, H = GROUND - 0.25;
  b.at(s.x, 0, s.z, s.rot);
  c.inner.at(s.x, 0, s.z, s.rot);
  const outer = s.old ? [m.sandstone, m.brick, m.plaster][s.style] : s.style === 1 || s.style === 2 ? m.brick : m.plaster;
  const [ground, tile] = ({ market: [m.marble, 3], clinic: [m.marble, 3], station: [m.marble, 3], police: [m.marble, 3], bank: [m.tiles, 3.2], post: [m.tiles, 3.2], bakery: [m.parquet, 2.4], phone: [m.granite, 3] } as Record<string, [THREE.Material, number]>)[s.id] ?? [m.wood, 2.4];
  // Shell
  b.add(ground, metricBox(w - 0.2, 0.02, d - 0.1, tile), 0, y + 0.01, -d / 2);
  b.box(outer, w, H, 0.2, 0, y, -d + 0.1, { solid: true, tile: 2.5 });
  for (const k of [-1, 1]) {
    b.box(outer, 0.2, H, d, k * (w / 2 - 0.1), y, -d / 2, { solid: true, tile: 2.5 });
    b.box(outer, 0.7, H, 0.34, k * (w / 2 - 0.35), y, -0.1, { solid: true, tile: 2.5 });
  }
  b.box(m.white, w - 0.1, 0.12, d - 0.1, 0, y + H - 0.12, -d / 2);
  // Coloured inner walls so every place has its own mood
  const inner = m.walls[s.id] ?? m.plaster;
  b.box(inner, w - 0.4, H - 0.12, 0.02, 0, y, -d + 0.215, { tile: 2.5 });
  for (const k of [-1, 1]) b.box(inner, 0.02, H - 0.12, d - 0.5, k * (w / 2 - 0.215), y, -d / 2, { tile: 2.5 });
  // Glass front with an open doorway
  const door = 1.25, glassW = w / 2 - 0.7 - door;
  for (const k of [-1, 1]) {
    const cx = k * (door + glassW / 2);
    b.box(m.metal, glassW, 0.35, 0.16, cx, y, -0.08);
    b.box(m.glass, glassW, 2.55, 0.04, cx, y + 0.35, -0.08);
    b.block(glassW, 2.9, 0.16, cx, y, -0.08);
    b.box(m.metal, 0.09, 2.9, 0.16, k * door, y, -0.08);
    const n = Math.round(glassW / 2.2);
    for (let i = 1; i < n; i++) b.box(m.metal, 0.06, 2.55, 0.1, k * door + (k * glassW * i) / n, y + 0.35, -0.08);
  }
  b.box(outer, w, H - 2.9, 0.3, 0, y + 2.9, -0.1, { tile: 2.5 });
  b.block(w, 40, d, 0, y + 2.9, -d / 2);
  if (s.old) {
    const h = s.floors * FLOOR, mat = m.oldFacades[(s.style + s.floors) % m.oldFacades.length];
    b.add(mat, metricBox(w, h, d, 12.8, FLOOR * 4), 0, y + H + h / 2, -d / 2);
    b.box(m.sandstone, w + 0.3, 0.28, d + 0.3, 0, y + H - 0.1, -d / 2, { tile: 2 });
    gable(b, m, 0, y + H + h, -d / 2, w, d, 4, mat);
  } else tower(b, m, 0, -d / 2, w, d, s.floors, s.style, y + H);
  // Interior light panels
  for (let i = -1; i <= 1; i++) for (const z of [-0.28, -0.68]) b.box(m.ceilingLight, 1.3, 0.04, 0.35, (i * w) / 3.4, y + H - 0.17, d * z);
  sign(root, s, info, y + H - 0.48);
  if (["cafe", "clothes", "restaurant", "market", "bakery", "post"].includes(s.id)) {
    awning(root, s, info.color, y + 2.95);
    b.block(w - 1.4, 0.5, 1.6, 0, y + 2.55, 0.8); // keeps the camera from ending up inside the awning
  }
  b.block(Math.min(9, w * 0.62), 0.9, 0.3, 0, y + H - 0.9, 0.15);

  const f = y + 0.02;
  furniture(c.inner, m, s, f, rnd);
  menuBoard(root, s, f);
}

export function attach(root: THREE.Object3D, s: ShopPlan, o: THREE.Object3D, x: number, y: number, z: number, ry = 0) {
  const g = new THREE.Group();
  g.position.set(s.x, 0, s.z); g.rotation.y = s.rot;
  o.position.set(x, y, z); o.rotation.y = ry;
  g.add(o);
  root.add(g);
}

export function sign(root: THREE.Object3D, s: ShopPlan, info: { en: string; color: string }, y: number, w = Math.min(9, s.w * 0.62), h = 0.72, z = 0.12) {
  const t = panelTexture(1024, Math.round((1024 * h) / w), (c, W, H) => {
    c.fillStyle = info.color; c.fillRect(0, 0, W, H);
    c.fillStyle = "#fff"; c.font = `800 ${H * 0.62}px "Be Vietnam Pro", system-ui, sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(info.en, W / 2, H / 2 + 2);
  });
  const mat = new THREE.MeshStandardMaterial({ map: t, emissive: "#fff", emissiveMap: t, emissiveIntensity: 0.45, roughness: 0.5 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), mat);
  attach(root, s, mesh, 0, y + 0.02, z);
}

function awning(root: THREE.Object3D, s: ShopPlan, color: string, y: number) {
  const t = panelTexture(256, 32, (c, W, H) => { for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? "#fbf7ef" : color; c.fillRect((i * W) / 16, 0, W / 16, H); } });
  t.wrapS = THREE.RepeatWrapping;
  const g = new THREE.PlaneGeometry(s.w - 1.6, 1.5);
  const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 }));
  mesh.castShadow = true;
  const tilt = new THREE.Group();
  mesh.rotation.x = -Math.PI / 2 + 0.32;
  tilt.add(mesh);
  attach(root, s, tilt, 0, y, 0.72);
}

const MENUS: Partial<Record<string, [string, string[]]>> = {
  cafe: ["TODAY'S MENU", ["Latte ........ $4.50", "Cappuccino ... $4.50", "Americano .... $3.50", "Croissant .... $3.00"]],
  restaurant: ["DINNER", ["Steak & fries .... $18", "Grilled salmon ... $16", "Mushroom pasta ... $13"]],
  clothes: ["SALE  −20%", ["Navy jacket ... $25", "White T-shirt ... $12"]],
  market: ["FRESH TODAY", ["Milk ... $2.50", "Bread ... $3.00", "Apples ... $4.00 / bag"]],
  hotel: ["RECEPTION", ["Single room ... $30 / night", "Breakfast 7:00 – 10:00", "Check-out 11:00"]],
  library: ["CITY LIBRARY", ["Library cards are free", "Borrow up to 5 books", "Please keep your voice down"]],
  clinic: ["CITY CLINIC", ["Please take a seat", "Tell us about any allergies"]],
  police: ["FRONT DESK", ["Lost & Found", "Emergencies: call 911"]],
  office: ["NOVATECH", ["We are hiring!", "Interviews today"]],
  bank: ["FIRST CITY BANK", ["Open an account today: no fees", "We will never ask for your PIN"]],
  post: ["PARCELS", ["Standard ..... 2 weeks ... $11", "Express ...... sold out today", "Please fill in a customs form"]],
  bakery: ["BAKED THIS MORNING", ["Baguette ........ $3", "Birthday cake ... $16", "Contains nuts? Just ask!"]],
  phone: ["VOLT DEALS", ["SIM card, 20 GB ... $10", "Phone charger ..... $9", "Screen repair: 2 days"]],
  cinema: ["TONIGHT", ["The Last Train ... 7:00", "Ocean Blue ....... 7:30", "Ticket $9    Popcorn $5"]],
  station: ["DEPARTURES", ["10:15  Seaview ...... Platform 2", "10:40  Riverton ..... Platform 1", "11:05  Hill Valley .. Platform 3"]],
};
export function menuBoard(root: THREE.Object3D, s: ShopPlan, y: number) {
  const data = MENUS[s.id];
  if (!data) return;
  const t = panelTexture(1024, 384, (c, W, H) => {
    c.fillStyle = s.id === "station" ? "#0b1220" : "#1f2a24"; c.fillRect(0, 0, W, H);
    c.strokeStyle = "#a88b5c"; c.lineWidth = 10; c.strokeRect(5, 5, W - 10, H - 10);
    c.textAlign = "center"; c.fillStyle = "#fcd34d"; c.font = '800 58px "Be Vietnam Pro", system-ui, sans-serif'; c.fillText(data[0], W / 2, 82);
    c.fillStyle = "#f5f5f0"; c.font = '500 42px "Be Vietnam Pro", system-ui, sans-serif';
    data[1].forEach((l, i) => c.fillText(l, W / 2, 152 + i * 60));
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 1.72), new THREE.MeshStandardMaterial({ map: t, emissive: "#fff", emissiveMap: t, emissiveIntensity: 0.5, roughness: 0.8 }));
  attach(root, s, mesh, s.id === "restaurant" ? 3 : 0, y + 2.68, -s.d + (s.h ? 0.32 : 0.25));
}

/** Furniture in shop coordinates, standing on height `y`. */
export function kit(b: Batch, m: Materials, s: ShopPlan, y: number, rnd: () => number) {
  const cz = -s.d + COUNTER_Z;
  const chair = (x: number, z: number, ry: number, mat: THREE.Material = m.darkWood) => {
    const c = Math.cos(ry), n = Math.sin(ry);
    b.box(mat, 0.42, 0.05, 0.42, x, y + 0.44, z, { ry });
    b.box(mat, 0.42, 0.45, 0.04, x - n * 0.2, y + 0.5, z - c * 0.2, { ry });
    for (const [a, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.box(m.metal, 0.035, 0.44, 0.035, x + c * a * 0.18 + n * q * 0.18, y, z - n * a * 0.18 + c * q * 0.18);
  };
  const table = (x: number, z: number, r = 0.42) => {
    b.cyl(m.darkWood, r, 0.05, x, y + 0.72, z, r, 24); b.cyl(m.metal, 0.04, 0.72, x, y, z); b.cyl(m.metal, 0.24, 0.03, x, y, z);
    b.block(r * 1.6, 0.8, r * 1.6, x, y, z);
  };
  const cup = (x: number, yy: number, z: number) => { b.cyl(m.white, 0.035, 0.09, x, yy, z, 0.045, 10); };
  const counter = (width: number, front: THREE.Material, x = 0) => {
    b.box(front, width, 1, 0.6, x, y, cz, { solid: true, tile: 2 });
    b.box(m.marble, width + 0.12, 0.06, 0.74, x, y + 1, cz, { tile: 2 });
  };
  const plant = (x: number, z: number) => {
    b.cyl(m.cream, 0.2, 0.42, x, y, z, 0.26); b.block(0.5, 1, 0.5, x, y, z);
    for (let i = 0; i < 14; i++) { const a = i * 2.4; b.add(m.leaf, new THREE.ConeGeometry(0.07, 0.75, 4), x + Math.cos(a) * 0.16, y + 0.75 + (i % 3) * 0.1, z + Math.sin(a) * 0.16, 0, Math.sin(a) * 0.5, -Math.cos(a) * 0.5); }
  };
  const pendant = (x: number, z: number) => {
    b.cyl(m.black, 0.012, 1.1, x, y + 2.75, z); b.cyl(m.black, 0.2, 0.18, x, y + 2.6, z, 0.06, 18);
    b.add(m.lampWarm, new THREE.SphereGeometry(0.08, 12, 8), x, y + 2.6, z);
  };
  const shelf = (x: number, z: number, len: number, ry: number, fill: "goods" | "books", h = 2) => {
    const c = Math.abs(Math.cos(ry)) > 0.5, W = c ? len : 0.45, D = c ? 0.45 : len;
    b.box(m.darkWood, W, h, D, x, y, z, { solid: true });
    const rows = Math.floor(h / 0.42);
    for (const side of [-1, 1]) for (let r = 0; r < rows; r++) for (let t = -len / 2 + 0.12; t < len / 2 - 0.08; ) {
      const bw = fill === "books" ? 0.05 + rnd() * 0.05 : 0.14 + rnd() * 0.12, bh = fill === "books" ? 0.24 + rnd() * 0.1 : 0.16 + rnd() * 0.16;
      const off = side * 0.24, px = c ? x + t : x + off, pz = c ? z + off : z + t;
      b.box(m.goods[Math.floor(rnd() * m.goods.length)], c ? bw * 0.92 : 0.12, bh, c ? 0.12 : bw * 0.92, px, y + 0.1 + r * 0.42, pz);
      t += bw;
    }
  };
  const sofa = (x: number, z: number, ry: number, mat: THREE.Material) => {
    const c = Math.cos(ry), n = Math.sin(ry);
    b.box(mat, 1.9, 0.42, 0.8, x, y, z, { ry }); b.box(mat, 1.9, 0.5, 0.2, x - n * 0.34, y + 0.38, z - c * 0.34, { ry });
    for (const k of [-0.88, 0.88]) b.box(mat, 0.18, 0.62, 0.8, x + c * k, y, z - n * k, { ry });
    b.block(Math.abs(c) * 1.9 + Math.abs(n) * 0.8, 0.8, Math.abs(n) * 1.9 + Math.abs(c) * 0.8, x, y, z);
  };
  const monitor = (x: number, z: number, ry: number) => {
    b.box(m.black, 0.55, 0.34, 0.03, x, y + 1.2, z, { ry }); b.box(m.screen, 0.51, 0.3, 0.01, x + Math.sin(ry) * 0.02, y + 1.22, z + Math.cos(ry) * 0.02, { ry }); b.box(m.black, 0.06, 0.16, 0.06, x, y + 1.06, z);
  };

  return { cz, chair, table, cup, counter, plant, pendant, shelf, sofa, monitor };
}

function furniture(b: Batch, m: Materials, s: ShopPlan, y: number, rnd: () => number) {
  const { w, d, id } = s, back = -d + 0.2;
  const { cz, chair, table, cup, counter, plant, pendant, shelf, sofa, monitor } = kit(b, m, s, y, rnd);

  switch (id) {
    case "bank": {
      counter(9, m.darkWood); for (const x of [-3, 0, 3]) monitor(x + 1, cz, Math.PI);
      for (const x of [-3, 3]) b.box(m.glass, 2.6, 0.9, 0.04, x, y + 1.06, cz + 0.25);
      // Vault door
      b.add(m.chrome, new THREE.CylinderGeometry(1.25, 1.25, 0.3, 40), 7.6, y + 1.5, back + 0.2, 0, Math.PI / 2);
      b.add(m.metal, new THREE.TorusGeometry(1.35, 0.14, 10, 40), 7.6, y + 1.5, back + 0.15);
      b.add(m.gold, new THREE.TorusGeometry(0.42, 0.045, 8, 28), 7.6, y + 1.5, back + 0.52);
      for (let i = 0; i < 3; i++) b.add(m.gold, new THREE.BoxGeometry(0.84, 0.05, 0.05), 7.6, y + 1.5, back + 0.52, 0, 0, (i * Math.PI) / 3);
      // Queue ropes
      for (const x of [-2.2, 2.2]) for (const z of [-3, -5, -7]) { b.cyl(m.gold, 0.03, 0.95, x, y, z); b.cyl(m.gold, 0.16, 0.03, x, y, z); b.block(0.2, 1, 0.2, x, y, z); if (z > -7) b.box(m.velvet, 0.035, 0.05, 2, x, y + 0.82, z - 1); }
      for (const k of [-1, 1]) { b.prop("sofa_03", k * 9.6, y, -4.4, -k * Math.PI / 2, 0.9, [0.9, 1, 2.5]); b.prop("potted_plant_02", k * 10.2, y, -1.2, k, 1.2, [0.6, 1, 0.6]); }
      b.prop("vintage_grandfather_clock_01", -8.4, y, back + 0.35, 0, 1, [0.7, 2, 0.5]);
      b.prop("brass_vase_01", -4.1, y + 1.06, cz, 0, 0.7);
      break;
    }
    case "post": {
      counter(8, m.fabricRed); monitor(1, cz, Math.PI); monitor(-2.6, cz, Math.PI);
      b.box(m.metal, 0.5, 0.06, 0.4, 2.5, y + 1.06, cz); b.box(m.chrome, 0.44, 0.03, 0.34, 2.5, y + 1.12, cz); b.prop("cardboard_box_01", 2.5, y + 1.15, cz, 0.3, 0.7);
      // Pigeonholes full of parcels
      for (const x of [-7.4, 7.4]) {
        for (let r = 0; r < 4; r++) { b.box(m.wood, 5.4, 0.05, 0.6, x, y + 0.15 + r * 0.72, back + 0.4); for (let i = 0; i < 6; i++) if (rnd() < 0.75) b.prop("cardboard_box_01", x - 2.2 + i * 0.88, y + 0.2 + r * 0.72, back + 0.4, rnd() * 0.5 - 0.25 + Math.PI / 2, 0.7 + rnd() * 0.55); }
        for (const k of [-2.7, 2.7]) b.box(m.wood, 0.06, 2.6, 0.6, x + k, y, back + 0.4);
        b.block(5.5, 2.5, 0.7, x, y, back + 0.4);
      }
      // PO boxes by the door
      for (const k of [-1, 1]) { b.box(m.metal, 0.35, 1.9, 3.6, k * (w / 2 - 0.4), y + 0.2, -4, { solid: true }); for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) b.box(m.gold, 0.02, 0.24, 0.32, k * (w / 2 - 0.59), y + 0.32 + r * 0.29, -5.6 + i * 0.4); }
      b.prop("hand_truck", 5.6, y, -7.4, 0.7, 1, [0.5, 1, 0.5]); b.prop("cardboard_box_01", 6.8, y, -7, 0.4, 1.4, [0.7, 0.6, 0.7]); b.prop("cardboard_box_01", 6.8, y + 0.47, -7, 0.9, 1.1);
      table(-5.6, -4, 0.55); table(4.8, -3.4, 0.55); plant(-10.4, -1);
      break;
    }
    case "bakery": {
      counter(7.8, m.wood); b.prop("cashregister_01", 2.9, y + 1.06, cz, Math.PI, 0.75);
      b.box(m.glass, 4.6, 0.55, 0.56, -1.4, y + 1.06, cz); b.box(m.wood, 4.6, 0.03, 0.56, -1.4, y + 1.61, cz);
      for (let i = 0; i < 4; i++) b.prop(i % 2 ? "carrot_cake" : "strawberry_chocolate_cake", -3.2 + i * 0.52, y + 1.07, cz, i, 1.25);
      for (let i = 0; i < 9; i++) b.prop("croissant", -0.9 + (i % 5) * 0.27, y + 1.07 + Math.floor(i / 5) * 0.06, cz + (i % 2 ? 0.1 : -0.1), 0.4 + i * 0.3, 1.1);
      // Bread wall
      for (const x of [-7, 0, 7]) for (let r = 0; r < 3; r++) {
        b.box(m.darkWood, 5.2, 0.05, 0.55, x, y + 0.75 + r * 0.62, back + 0.35);
        for (let i = 0; i < 5; i++) {
          b.prop("wicker_basket_01", x - 2 + i, y + 0.8 + r * 0.62, back + 0.35, 0, 1.7);
          if ((i + r) % 2) for (let q = 0; q < 6; q++) b.prop("hamburger_buns", x - 2.2 + i + (q % 3) * 0.19, y + 0.94 + r * 0.62, back + 0.26 + Math.floor(q / 3) * 0.17, q, 1.5);
          else for (let q = 0; q < 5; q++) b.add(m.crust, new THREE.CapsuleGeometry(0.05, 0.5, 4, 8), x - 2 + i, y + 0.95 + (q > 2 ? 0.08 : 0) + r * 0.62, back + 0.22 + (q % 3) * 0.12 + (q > 2 ? 0.06 : 0), 0.06 * (q - 2), 0, Math.PI / 2);
        }
      }
      for (const [x, z] of [[-7.6, -2.6], [-7.6, -5.8], [7.6, -2.6], [7.6, -5.8]]) b.prop("outdoor_table_chair_set_01", x, y, z, x > 0 ? 0.4 : -0.4, 1, [0.8, 0.8, 1.7]);
      for (const x of [-4, 0, 4]) for (const z of [-3, -6.5]) pendant(x, z);
      b.prop("standing_chalkboard_01", 2.6, y, -1.3, -0.5, 0.8, [0.6, 1, 0.5]); b.prop("potted_plant_01", -10.6, y, -1, 0, 1.2, [0.6, 1, 0.6]); b.prop("potted_plant_01", 10.6, y, -1, 2, 1.2, [0.6, 1, 0.6]);
      break;
    }
    case "phone": {
      counter(5, m.white); monitor(1.6, cz, Math.PI);
      for (const x of [-7.4, -3.4, 3.4, 7.4]) for (const z of [-3, -6.2]) {
        b.box(m.wood, 2.4, 0.07, 1.1, x, y + 0.86, z); for (const k of [-1.05, 1.05]) b.box(m.white, 0.1, 0.86, 0.9, x + k, y, z);
        b.block(2.4, 1, 1.1, x, y, z);
        const goods = (["classic_laptop", "camera_01", "gaming_console", "boombox"] as const)[(Math.abs(Math.round(x)) + (z < -5 ? 1 : 0)) % 4];
        for (const k of [-0.7, 0.35]) b.prop(goods, x + k, y + 0.93, z, x > 0 ? 0.3 : -0.3, goods === "camera_01" ? 1.5 : goods === "boombox" ? 0.8 : 0.75);
        for (let i = 0; i < 4; i++) { b.box(m.black, 0.08, 0.012, 0.16, x - 0.95 + i * 0.62, y + 0.93, z + 0.42); b.box(m.screen, 0.07, 0.004, 0.145, x - 0.95 + i * 0.62, y + 0.942, z + 0.42); }
      }
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { b.box(m.black, 0.06, 1, 1.75, k * (w / 2 - 0.26), y + 1.35, -3 - i * 2.4); b.box(m.screen, 0.02, 0.9, 1.65, k * (w / 2 - 0.3), y + 1.4, -3 - i * 2.4); }
      for (let i = 0; i < 4; i++) b.prop(i % 2 ? "television_01" : "television_02", -9.6 + (i % 2) * 0.9, y + (i > 1 ? 0.48 : 0), back + 0.7, 0.2 * i, 1.05);
      b.block(2, 1, 0.8, -9.2, y, back + 0.7);
      shelf(8.6, back + 0.5, 4, 0, "goods", 2); plant(10.6, -1);
      break;
    }
    case "cafe": {
      counter(7.6, m.wood);
      b.box(m.chrome, 0.9, 0.48, 0.45, -2.3, y + 1.06, cz); b.box(m.black, 0.8, 0.05, 0.3, -2.3, y + 1.54, cz);
      b.box(m.glass, 1.5, 0.45, 0.5, 2.5, y + 1.06, cz);
      for (let i = 0; i < 6; i++) b.add(m.paintYellow, new THREE.TorusGeometry(0.075, 0.04, 6, 10, 4.2), 1.95 + i * 0.22, y + 1.11, cz, 0, Math.PI / 2);
      for (let i = 0; i < 9; i++) cup(-3.3 + (i % 3) * 0.1, y + 1.06 + Math.floor(i / 3) * 0.09, cz);
      b.box(m.darkWood, 7, 0.06, 0.34, 0, y + 1.42, back + 0.2);
      for (let i = 0; i < 18; i++) b.cyl(m.goods[i % 7], 0.07, 0.2, -3.2 + i * 0.38, y + 1.48, back + 0.2);
      for (const [x, z] of [[-5.4, -2.4], [-5.4, -5.2], [5.4, -2.4], [5.4, -5.2], [-2.9, -2.2], [2.9, -2.2]]) { table(x, z); chair(x - 0.75, z, Math.PI / 2); chair(x + 0.75, z, -Math.PI / 2); cup(x + 0.1, y + 0.77, z + 0.08); pendant(x, z); }
      plant(-w / 2 + 0.8, -0.9); plant(w / 2 - 0.8, -0.9);
      break;
    }
    case "restaurant": {
      for (const [x, z] of [[-5, -2.4], [-5, -7.6], [0.6, -2.4], [4.8, -2.4], [4.8, -5.6], [1, -6.6]]) {
        b.box(m.white, 1.3, 0.05, 0.85, x, y + 0.72, z); b.box(m.darkWood, 0.14, 0.72, 0.5, x, y, z); b.block(1.2, 0.8, 0.8, x, y, z);
        chair(x - 0.95, z, Math.PI / 2, m.fabricRed); chair(x + 0.95, z, -Math.PI / 2, m.fabricRed);
        for (const k of [-0.4, 0.4]) b.cyl(m.white, 0.14, 0.015, x + k, y + 0.77, z, 0.16, 20);
        b.cyl(m.lampWarm, 0.03, 0.1, x, y + 0.77, z); pendant(x, z);
      }
      b.box(m.darkWood, 5.6, 1.1, 0.6, 3, y, back + 1.1, { solid: true });
      for (let i = 0; i < 16; i++) b.cyl(m.goods[(i * 3) % 7], 0.045, 0.3, 0.6 + i * 0.32, y + 1.1, back + 1.1, 0.02);
      plant(-w / 2 + 0.7, -0.9); plant(w / 2 - 0.7, -0.9);
      break;
    }
    case "clothes": {
      counter(3.2, m.white); monitor(1, cz, Math.PI);
      const rack = (x: number, z: number) => {
        b.box(m.chrome, 2, 0.04, 0.04, x, y + 1.45, z); for (const k of [-1, 1]) b.box(m.chrome, 0.04, 1.45, 0.4, x + k, y, z);
        for (let i = 0; i < 13; i++) b.box(m.goods[Math.floor(rnd() * 7)], 0.05, 0.75, 0.42, x - 0.85 + i * 0.14, y + 0.66, z);
        b.block(2.1, 1.5, 0.5, x, y, z);
      };
      for (const x of [-4.7, 4.7]) for (const z of [-2.4, -4.6, -6.8]) rack(x, z);
      b.box(m.wood, 1.8, 0.8, 0.9, 0, y, -4, { solid: true });
      for (let i = 0; i < 8; i++) b.box(m.goods[i % 7], 0.36, 0.07, 0.3, -0.6 + (i % 4) * 0.4, y + 0.8 + Math.floor(i / 4) * 0.07, -4);
      for (const k of [-1, 1]) { b.box(m.fabricBlue, 1.3, 2.2, 0.05, k * 5.2, y, back + 1.6); b.box(m.chrome, 1.4, 0.05, 0.05, k * 5.2, y + 2.2, back + 1.6); }
      break;
    }
    case "market": {
      counter(3.6, m.fabricGreen); monitor(-1, cz, Math.PI); b.box(m.black, 1.4, 0.02, 0.5, 0.7, y + 1.06, cz);
      for (const x of [-9.2, -7, -4.8, 4.8, 7, 9.2]) shelf(x, -5.6, 5.2, Math.PI / 2, "goods", 1.8);
      for (const k of [-1, 1]) {
        b.box(m.wood, 2.4, 0.8, 1, k * 3, y, -1.9, { solid: true });
        for (let i = 0; i < 40; i++) b.add(m.goods[k > 0 ? (i % 3 ? 0 : 2) : i % 2 ? 6 : 1], new THREE.SphereGeometry(0.075, 8, 6), k * 3 - 1 + (i % 10) * 0.22, y + 0.86 + (i > 29 ? 0.08 : 0), -2.25 + (Math.floor(i / 10) % 4) * 0.2);
      }
      break;
    }
    case "hotel": {
      counter(6, m.darkWood); monitor(-1.6, cz, Math.PI); monitor(1.6, cz, Math.PI);
      b.cyl(m.paintYellow, 0.06, 0.05, 0.5, y + 1.06, cz + 0.15, 0.03);
      for (const k of [-1, 1]) { sofa(k * 7.6, -3.2, -k * Math.PI / 2, m.leather); sofa(k * 5, -6.2, 0, m.leather); table(k * 5.8, -4, 0.5); plant(k * 10.6, -1); plant(k * 4.4, -13); }
      b.add(m.fabricRed, metricBox(2.4, 0.015, 7.4, 1), 0, y + 0.01, -4.4);
      for (const x of [-4, 0, 4]) for (const z of [-3, -6]) pendant(x, z);
      break;
    }
    case "library": {
      counter(4, m.darkWood); monitor(1.2, cz, Math.PI);
      for (const x of [-6.2, -4, 4, 6.2]) shelf(x, -5, 5.4, Math.PI / 2, "books", 2.3);
      b.box(m.wood, 2.6, 0.06, 1.1, 0, y + 0.72, -3.4); for (const k of [-1.1, 1.1]) b.box(m.darkWood, 0.1, 0.72, 0.9, k, y, -3.4);
      b.block(2.6, 0.8, 1.1, 0, y, -3.4);
      for (const x of [-0.7, 0.7]) { chair(x, -2.6, Math.PI); chair(x, -4.2, 0); b.box(m.goods[x > 0 ? 0 : 3], 0.24, 0.04, 0.32, x, y + 0.78, -3.3); }
      break;
    }
    case "clinic": {
      counter(4.4, m.white); monitor(1.4, cz, Math.PI);
      for (const k of [-1, 1]) for (let i = 0; i < 3; i++) chair(k * (w / 2 - 0.7), -2 - i * 0.7, -k * Math.PI / 2, m.fabricBlue);
      b.box(m.white, 0.9, 0.62, 2, -5.6, y, -8.4, { solid: true }); b.box(m.fabricBlue, 0.86, 0.1, 1.96, -5.6, y + 0.62, -8.4); b.box(m.white, 0.6, 0.1, 0.36, -5.6, y + 0.72, -9.1);
      for (const [rw, rh] of [[0.7, 0.2], [0.2, 0.7]]) b.box(m.goods[0], rw, rh, 0.03, 4.8, y + 2.2 - rh / 2, back + 0.03);
      plant(w / 2 - 0.8, -8);
      break;
    }
    case "police": {
      counter(6, m.fabricBlue); monitor(-1.5, cz, Math.PI); monitor(1.5, cz, Math.PI);
      for (const k of [-1, 1]) { for (let i = 0; i < 3; i++) chair(k * (w / 2 - 0.7), -2 - i * 0.7, -k * Math.PI / 2, m.black); b.box(m.metal, 0.6, 1.4, 0.7, k * 5.4, y, back + 0.6, { solid: true }); }
      break;
    }
    case "office": {
      counter(3.4, m.white); monitor(1, cz, Math.PI);
      for (const x of [-8.4, -5, 5, 8.4]) for (const z of [-3.2, -6.6]) {
        b.box(m.wood, 1.6, 0.05, 0.8, x, y + 0.72, z); for (const k of [-0.75, 0.75]) b.box(m.metal, 0.05, 0.72, 0.7, x + k, y, z);
        b.block(1.6, 0.8, 0.8, x, y, z); chair(x, z + 0.75, Math.PI, m.black);
        b.box(m.black, 0.6, 0.36, 0.03, x, y + 0.9, z - 0.2); b.box(m.screen, 0.56, 0.32, 0.01, x, y + 0.92, z - 0.18);
      }
      chair(-0.5, cz + 1.3, Math.PI, m.leather);
      plant(-10.6, -1); plant(10.6, -1);
      break;
    }
    case "station": {
      counter(5, m.fabricBlue); b.box(m.glass, 5, 0.9, 0.04, 0, y + 1.06, cz + 0.25);
      for (const x of [-8, -4.6, 4.6, 8]) for (const z of [-3, -6.4]) { b.box(m.wood, 2, 0.08, 0.5, x, y + 0.42, z); b.box(m.metal, 0.1, 0.42, 0.4, x - 0.8, y, z); b.box(m.metal, 0.1, 0.42, 0.4, x + 0.8, y, z); b.block(2, 0.5, 0.5, x, y, z); }
      for (const k of [-1, 1]) b.box(m.goods[3], 0.9, 1.6, 0.6, k * 9.8, y, back + 0.5, { solid: true });
      break;
    }
  }
}
