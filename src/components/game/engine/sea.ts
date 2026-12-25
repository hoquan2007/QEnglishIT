import * as THREE from "three";
import { metricBox } from "./batch";
import { attach, seeded, type Chunk } from "./city";
import { promenade } from "./districts";
import { CURB, PIER, SAND, SEA_LEVEL, WHEEL, sandHeight, type ShopPlan } from "./layout";
import { panelTexture, type Materials } from "./materials";

// Sunny Bay: beach, water, pier with a big wheel, palms, boats and gulls.

export type Sea = {
  update: (t: number, dt: number, night: number, near: boolean) => void;
  /** Where a rider in cabin `i` sits at time `t`. */
  cabin: (i: number, t: number, out: THREE.Vector3) => THREE.Vector3;
  /** The cabin that is lowest right now. */
  lowest: (t: number) => number;
};

const FONT = '"Be Vietnam Pro", system-ui, sans-serif';
const SPIN = 0.075; // wheel speed in radians per second

export function buildSea(c: Chunk, m: Materials, rich: boolean, lamps: THREE.Vector3[]): Sea {
  const rnd = seeded(909), { b, inner, root } = c;
  promenade(c, m, lamps);
  beach(c, m, rnd);
  pier(c, m, rnd, lamps);
  lighthouse(c, m);
  for (let x = -166; x <= 166; x += 15.1) if (Math.abs(x) > 7 && Math.abs(x + 16) > 5) palm(c, m, x + rnd() * 3, SAND + 1.4 + rnd() * 1.6, 5.4 + rnd() * 2.6, rnd);
  for (const [x, z] of [[-58, 131], [-31, 134], [22, 136], [47, 130], [62, 134], [-74, 129]]) palm(c, m, x, z, 6 + rnd() * 2, rnd);

  const water = sea(m);
  root.add(water.mesh);
  const wheel = bigWheel(root, m), boats = sailing(root, m, rnd), gulls = flock(c.detail, rich ? 14 : 8, rnd);
  b.at(0, 0, 0); inner.at(0, 0, 0);
  // Moored tall ship, buoys
  b.prop("dutch_ship_large_01", 47, SEA_LEVEL - 1.9, 197, -0.42, 1);
  b.prop("lateral_sea_marker", -52, SEA_LEVEL - 1.2, 214, 0.4, 0.75, undefined, 0.05, 0.06); b.prop("ocean_buoy", 27, SEA_LEVEL - 0.7, 236, 1, 1.1, undefined, -0.05, 0.04); b.prop("ocean_buoy", -86, SEA_LEVEL - 0.7, 196, 0, 1.1);
  return {
    cabin: wheel.cabin, lowest: wheel.lowest,
    update(t, dt, night, near) {
      water.time.value = t; water.night.value = night;
      wheel.update(t, night);
      boats(t);
      if (near) gulls(t);
      void dt;
    },
  };
}

function beach(c: Chunk, m: Materials, rnd: () => number) {
  const { b, inner } = c, L = 1000;
  // Sand that dips under the water, with small dunes near the top
  const g = new THREE.PlaneGeometry(L, 62, 240, 40).rotateX(-Math.PI / 2).translate(0, 0, SAND + 31), p = g.attributes.position as THREE.BufferAttribute, uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), dry = THREE.MathUtils.smoothstep(z, SAND + 1, SAND + 5) * (1 - THREE.MathUtils.smoothstep(z, 142, 150));
    p.setY(i, sandHeight(z) - 0.015 + Math.sin(x * 0.41) * Math.cos(z * 0.53 + x * 0.12) * 0.035 * dry);
    uv.setXY(i, x / 5, z / 5);
  }
  g.computeVertexNormals();
  b.at(0, 0, 0).add(m.sand, g);
  inner.at(0, 0, 0);

  // Ice cream stand facing the promenade
  const kx = -16, kz = 121.9;
  for (const [x, z] of [[-1.7, -0.9], [1.7, -0.9], [-1.7, 1.5], [1.7, 1.5]]) b.box(m.white, 0.1, 2.5, 0.1, kx + x, CURB, kz + z);
  for (const k of [-1.3, 1.3]) b.box(m.white, 0.06, 0.55, 0.06, kx + k, CURB + 2.55, kz - 1.54);
  b.box(m.mint, 3.5, 1, 0.55, kx, CURB - 0.1, kz - 0.75, { solid: true }); b.box(m.white, 3.7, 0.07, 0.75, kx, CURB + 0.9, kz - 0.75); b.box(m.mint, 3.5, 2.3, 0.08, kx, CURB - 0.1, kz + 1.5, { solid: true });
  for (const k of [-1, 1]) b.box(m.mint, 0.08, 1, 2.3, kx + k * 1.7, CURB - 0.1, kz + 0.35, { solid: true });
  for (let i = 0; i < 9; i++) { b.add(i % 2 ? m.white : m.pink, new THREE.BoxGeometry(0.46, 0.04, 3.4), kx - 1.84 + i * 0.46, CURB + 2.62, kz + 0.1, 0, -0.1); b.add(i % 2 ? m.white : m.pink, new THREE.CylinderGeometry(0.23, 0.23, 0.03, 16, 1, false, -Math.PI / 2, Math.PI), kx - 1.84 + i * 0.46, CURB + 2.46, kz - 1.6, 0, Math.PI / 2); }
  for (let i = 0; i < 4; i++) { b.cyl([m.orange, m.cream, m.leather, m.white][i], 0.16, 0.1, kx - 1.2 + i * 0.42, CURB + 0.95, kz - 0.7, 0.16, 18); b.add([m.orange, m.cream, m.leather, m.white][i], new THREE.SphereGeometry(0.13, 14, 10), kx - 1.2 + i * 0.42, CURB + 1.08, kz - 0.7); }
  b.add(m.crust, new THREE.ConeGeometry(0.34, 1, 18).rotateX(Math.PI), kx, CURB + 3.2, kz - 0.6); b.add(m.pink, new THREE.SphereGeometry(0.4, 20, 14), kx, CURB + 3.85, kz - 0.6); b.add(m.cream, new THREE.SphereGeometry(0.33, 20, 14), kx, CURB + 4.3, kz - 0.6); b.add(m.red, new THREE.SphereGeometry(0.1, 12, 8), kx, CURB + 4.66, kz - 0.6);
  board(c.root, 3.2, 0.62, (q, W, H) => { q.fillStyle = "#e8557f"; q.fillRect(0, 0, W, H); label(q, "LILY'S ICE CREAM", W / 2, H / 2, H * 0.52, "#fff"); }, kx, CURB + 3.02, kz - 1.58, Math.PI);
  board(c.detail, 1.5, 1, (q, W, H) => { q.fillStyle = "#fff8ec"; q.fillRect(0, 0, W, H); label(q, "One cone  $3.50", W / 2, H * 0.22, H * 0.13, "#b3122f"); ["Mango", "Vanilla", "Chocolate", "Coconut"].forEach((f, i) => label(q, f, W / 2, H * (0.42 + i * 0.145), H * 0.1, "#3b2a16", 600)); }, kx - 0.9, CURB + 1.6, kz + 1.44, Math.PI);

  // Parasols, loungers and towels, in loose rows
  const cloth = [m.red, m.fabricBlue, m.yellow, m.teal, m.pink, m.orange];
  for (let i = 0; i < 20; i++) {
    const x = -92 + i * 9.6 + rnd() * 4, z = 131 + (i % 3) * 5 + rnd() * 2, y = sandHeight(z), col = cloth[i % 6];
    if (Math.abs(x) < 8 || (x > 24 && x < 38) || (x < -40 && x > -50)) continue;
    inner.cyl(m.white, 0.03, 2.3, x, y - 0.1, z); inner.block(0.2, 2, 0.2, x, y, z);
    for (let k = 0; k < 8; k++) inner.add(k % 2 ? m.white : col, new THREE.ConeGeometry(1.45, 0.52, 3, 1, true, (k * Math.PI) / 4, Math.PI / 4), x, y + 2.25, z);
    for (const s of [-1, 1]) {
      const lx = x + s * 1.05, lz = z + 0.35;
      if (i % 4 === 3) { inner.box(cloth[(i + (s > 0 ? 2 : 4)) % 6], 0.95, 0.025, 1.9, lx, y + 0.01, lz, { ry: s * 0.12 }); continue; }
      inner.box(m.white, 0.66, 0.06, 1.25, lx, y + 0.3, lz - 0.3); inner.add(m.white, new THREE.BoxGeometry(0.66, 0.06, 0.8), lx, y + 0.53, lz + 0.62, 0, -0.62); inner.box(col, 0.52, 0.03, 1.2, lx, y + 0.36, lz - 0.3);
      for (const q of [-0.75, 0.2]) inner.box(m.chrome, 0.6, 0.3, 0.04, lx, y, lz + q);
      inner.block(0.7, 0.6, 1.9, lx, y, lz);
    }
  }
  // Lifeguard tower between two yellow flags
  const tx = 34, tz = 131.5, ty = sandHeight(tz);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.add(m.white, new THREE.BoxGeometry(0.13, 2.4, 0.13), tx + x * 1.15, ty + 1.1, tz + z * 1.05, 0, z * 0.07, -x * 0.07);
  b.box(m.planks, 3, 0.12, 2.8, tx, ty + 2.1, tz, { tile: 2 }); b.box(m.red, 2, 1.1, 0.07, tx, ty + 2.2, tz - 0.95); for (const k of [-1, 1]) { b.box(m.red, 0.07, 1.1, 1.9, tx + k, ty + 2.2, tz); b.box(m.white, 0.08, 1.15, 0.08, tx + k, ty + 3.25, tz - 0.95); b.box(m.white, 0.08, 1.15, 0.08, tx + k, ty + 3.25, tz + 0.9); }
  b.add(m.red, new THREE.ConeGeometry(2, 0.75, 4, 1).rotateY(Math.PI / 4), tx, ty + 4.75, tz); for (let i = 0; i < 6; i++) b.box(m.white, 0.8, 0.05, 0.16, tx, ty + 0.3 + i * 0.33, tz - 2.5 + i * 0.2); for (const k of [-0.42, 0.42]) b.add(m.white, new THREE.BoxGeometry(0.07, 2.6, 0.1), tx + k, ty + 1.1, tz - 2, 0, 0.55);
  b.block(2.8, 4.5, 2.8, tx, ty, tz); inner.prop("lifebuoy", tx + 1.07, ty + 2.35, tz + 0.3, Math.PI / 2, 0.95); inner.prop("life_jacket", tx - 1.08, ty + 2.28, tz, -Math.PI / 2, 0.9);
  board(c.root, 1.8, 0.45, (q, W, H) => { q.fillStyle = "#fff"; q.fillRect(0, 0, W, H); label(q, "LIFEGUARD", W / 2, H / 2, H * 0.62, "#b3122f"); }, tx, ty + 2.75, tz - 1.0, Math.PI);
  for (const x of [24, 45]) { const y = sandHeight(147); b.cyl(m.white, 0.035, 3.2, x, y, 147, 0.03, 8); b.box(m.yellow, 1.1, 0.75, 0.02, x + 0.57, y + 2.4, 147); b.block(0.2, 2, 0.2, x, y, 147); }
  board(c.root, 1.7, 1.2, (q, W, H) => { q.fillStyle = "#fff"; q.fillRect(0, 0, W, H); q.fillStyle = "#0e7490"; q.fillRect(0, 0, W, H * 0.22); label(q, "SWIM SAFELY", W / 2, H * 0.11, H * 0.12, "#fff"); q.fillStyle = "#f0b90b"; q.fillRect(W * 0.08, H * 0.34, W * 0.13, H * 0.16); q.fillStyle = "#c22a22"; q.fillRect(W * 0.08, H * 0.64, W * 0.13, H * 0.16); label(q, "Swim between", W * 0.6, H * 0.38, H * 0.08, "#0f172a", 600); label(q, "the yellow flags", W * 0.6, H * 0.48, H * 0.08, "#0f172a", 600); label(q, "Red flag:", W * 0.6, H * 0.67, H * 0.08, "#0f172a", 600); label(q, "do not swim", W * 0.6, H * 0.77, H * 0.08, "#0f172a", 600); }, 28.2, 1.7, 126, Math.PI);
  for (const k of [-0.7, 0.7]) b.box(m.metal, 0.07, 2.2, 0.07, 28.2 + k, 0.1, 126.05);
  // Volleyball court
  const vx = -66, vz = 134, vy = sandHeight(vz);
  for (const k of [-4.6, 4.6]) { b.cyl(m.metal, 0.06, 2.6, vx + k, vy - 0.1, vz, 0.06, 10); b.block(0.2, 2.5, 0.2, vx + k, vy, vz); } b.box(m.netting, 9.2, 0.95, 0.02, vx, vy + 1.45, vz); b.box(m.white, 9.2, 0.07, 0.04, vx, vy + 2.4, vz); b.add(m.yellow, new THREE.SphereGeometry(0.13, 16, 12), vx + 2, vy + 0.13, vz - 2.4);
  for (const k of [-8, 8]) b.box(m.fabricBlue, 9.2, 0.02, 0.07, vx, vy + 0.01, vz + k); for (const k of [-4.6, 4.6]) b.box(m.fabricBlue, 0.07, 0.02, 16, vx + k, vy + 0.01, vz);
  // Surfboards, sand castle, picnic tables, rocks
  for (let i = 0; i < 6; i++) { const s = new THREE.SphereGeometry(1, 20, 12).scale(0.27, 1.15, 0.04); inner.add(cloth[i], s, 17 + i * 0.75, sandHeight(125) + 1.05, 125, 0.15 * (i % 3) - 0.15, -0.16); inner.box(m.white, 0.03, 2.1, 0.09, 17 + i * 0.75, sandHeight(125) + 0.02, 125); } inner.box(m.wood, 5, 0.09, 0.09, 18.9, sandHeight(125) + 0.85, 125.28); inner.block(5, 2, 0.5, 18.9, 0, 125);
  const sx = -42.6, sz = 129, sy = sandHeight(sz); for (const [x, z, r, h] of [[0, 0, 0.42, 0.34], [-0.42, -0.35, 0.16, 0.5], [0.42, -0.35, 0.16, 0.46], [-0.42, 0.38, 0.16, 0.42], [0.42, 0.38, 0.16, 0.5], [0, 0, 0.2, 0.68]]) { inner.cyl(m.sand, r, h, sx + x, sy, sz + z, r * 0.86, 14); inner.add(m.sand, new THREE.ConeGeometry(r * 0.8, r, 14), sx + x, sy + h + r / 2, sz + z); } inner.box(m.red, 0.16, 0.1, 0.01, sx + 0.08, sy + 0.98, sz); inner.cyl(m.red, 0.12, 0.2, sx + 1, sy, sz + 0.5, 0.15, 14);
  for (const x of [-27, 56, -84]) inner.prop("wooden_picnic_table", x, 0.06, 125.2, 0.2, 1, [2, 0.8, 2.6]);
  for (const x of [8.5, -8.5]) inner.prop("plastic_monobloc_chair_01", x, 0.08, 124.6, x > 0 ? 0.5 : -0.4, 1, [0.6, 0.9, 0.6]);
  inner.prop("football", -61, sandHeight(130), 130, 0, 1);
  for (let i = 0; i < 26; i++) { const west = i % 2, x = west ? -96 - rnd() * 74 : 96 + rnd() * 70, z = 146 + rnd() * 12; b.prop("boulder_01", x, sandHeight(z) - 0.35, z, rnd() * 6, 1.1 + rnd() * 1.8, [1.5, 1.6, 1.8]); }
}

function pier(c: Chunk, m: Materials, rnd: () => number, lamps: THREE.Vector3[]) {
  const { b, inner } = c, D = PIER.deck, len = PIER.z1 - PIER.z0;
  b.at(0, 0, 0); inner.at(0, 0, 0);
  // Sloping start, then level boards
  const ramp = Math.hypot(12, D - CURB), tilt = Math.atan2(D - CURB, 12);
  b.add(m.planks, metricBox(PIER.w * 2 + 0.3, 0.12, ramp, 2.2), 0, (D + CURB) / 2 - 0.05, PIER.z0 + 6, 0, -tilt);
  b.box(m.planks, PIER.w * 2 + 0.3, 0.12, len - 12, 0, D - 0.11, PIER.z0 + 12 + (len - 12) / 2, { tile: 2.2 });
  b.box(m.planks, PIER.wide * 2 + 0.3, 0.12, PIER.end - PIER.z1, 0, D - 0.11, (PIER.z1 + PIER.end) / 2, { tile: 2.2 });
  const deck = (z: number) => (z < PIER.z0 + 12 ? CURB + ((D - CURB) * (z - PIER.z0)) / 12 : D);
  for (let z = PIER.z0 + 3; z <= PIER.z1; z += 5) for (const k of [-1, 1]) { b.cyl(m.darkWood, 0.2, 5, k * (PIER.w - 0.3), deck(z) - 5.1, z, 0.18, 10); if (k > 0) b.box(m.darkWood, PIER.w * 2, 0.25, 0.2, 0, deck(z) - 0.38, z); }
  for (let x = -18; x <= 18; x += 6) for (const z of [184, 191, 198, 205, 212.5]) b.cyl(m.darkWood, 0.24, 6, x, D - 6.1, z, 0.22, 10);
  // Rails with rope between the posts
  const rail = (x0: number, z0: number, x1: number, z1: number) => {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / 2.4)), along = Math.abs(x1 - x0) > 0.1;
    for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n; b.box(m.darkWood, 0.13, 1.08, 0.13, x, deck(z) - 0.05, z); }
    for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / n, z = z0 + ((z1 - z0) * (i + 0.5)) / n, s = L / n, t = !along && z < PIER.z0 + 12 ? tilt : 0; for (const h of [0.5, 0.98]) b.add(m.darkWood, new THREE.BoxGeometry(along ? s : 0.07, 0.07, along ? 0.07 : s), x, deck(z) + h, z, 0, -t); }
    b.block(along ? L : 0.2, 3.1, along ? 0.2 : L, (x0 + x1) / 2, -1, (z0 + z1) / 2);
  };
  for (const k of [-1, 1]) { rail(k * PIER.w, PIER.z0 + 0.2, k * PIER.w, PIER.z1); rail(k * PIER.w, PIER.z1, k * PIER.wide, PIER.z1); rail(k * PIER.wide, PIER.z1, k * PIER.wide, PIER.end); }
  rail(-PIER.wide, PIER.end, PIER.wide, PIER.end);
  for (let z = 126; z < 182; z += 11) for (const k of [-1, 1]) { b.prop("street_lamp_01", k * (PIER.w - 0.35), deck(z), z, k * Math.PI / 2, 0.85); b.block(0.25, 3, 0.25, k * (PIER.w - 0.35), 0, z); lamps.push(new THREE.Vector3(k * (PIER.w - 0.35), deck(z) + 3.1, z)); }
  for (const [x, z] of [[-17, 184], [17, 184], [-18, 211], [18, 211]]) { b.prop("street_lamp_01", x, D, z, 0, 0.95); b.block(0.3, 3, 0.3, x, 0, z); lamps.push(new THREE.Vector3(x, D + 3.5, z)); }
  // Fence around the foot of the wheel, open where riders step in
  b.block(15.6, 4, 7.6, 0, 0, WHEEL.z);
  for (const [x0, x1, z] of [[-7.8, -1.2, -3.8], [1.2, 7.8, -3.8], [-7.8, 7.8, 3.8]]) { b.box(m.white, x1 - x0, 0.07, 0.07, (x0 + x1) / 2, D + 0.95, WHEEL.z + z); b.box(m.white, x1 - x0, 0.06, 0.06, (x0 + x1) / 2, D + 0.5, WHEEL.z + z); for (let x = x0; x <= x1 + 0.01; x += (x1 - x0) / Math.round((x1 - x0) / 1.1)) b.box(m.white, 0.07, 1, 0.07, x, D, WHEEL.z + z); }
  for (const k of [-7.8, 7.8]) { b.box(m.white, 0.07, 0.07, 7.6, k, D + 0.95, WHEEL.z); b.box(m.white, 0.06, 0.06, 7.6, k, D + 0.5, WHEEL.z); }
  // Arch over the entrance
  for (const k of [-1, 1]) { b.box(m.white, 0.5, 4.6, 0.5, k * 4.4, CURB, PIER.z0 + 0.1, { solid: true }); b.add(m.gold, new THREE.SphereGeometry(0.34, 18, 12), k * 4.4, CURB + 4.9, PIER.z0 + 0.1); }
  b.box(m.teal, 9.2, 1.15, 0.3, 0, CURB + 3.6, PIER.z0 + 0.1);
  for (const r of [0, Math.PI]) board(c.root, 8.2, 0.95, (q, W, H) => { q.fillStyle = "#137a72"; q.fillRect(0, 0, W, H); label(q, "SUNNY BAY PIER", W / 2, H / 2, H * 0.72, "#fff3c4", 900); }, 0, CURB + 4.17, PIER.z0 + 0.1 + (r ? -0.17 : 0.17), r, 0.5);
  for (let i = 0; i <= 26; i++) b.add(m.bulbs, new THREE.SphereGeometry(0.065, 8, 6), -4.4 + i * 0.338, CURB + 4.84, PIER.z0 - 0.08);
  // Benches, barrels, fishing corner
  for (const [x, z, r] of [[-3.3, 140, Math.PI / 2], [3.3, 151, -Math.PI / 2], [-3.3, 162, Math.PI / 2], [3.3, 173, -Math.PI / 2], [-12, 212.6, Math.PI], [4, 212.6, Math.PI]] as const) { const cs = Math.cos(r), sn = Math.sin(r); for (let i = 0; i < 3; i++) inner.box(m.wood, 1.8, 0.05, 0.13, x + sn * (i * 0.16 - 0.16), D + 0.44, z + cs * (i * 0.16 - 0.16), { ry: r }); for (let i = 0; i < 2; i++) inner.box(m.wood, 1.8, 0.13, 0.05, x - sn * 0.27, D + 0.62 + i * 0.19, z - cs * 0.27, { ry: r }); for (const k of [-0.75, 0.75]) inner.box(m.metal, 0.06, 0.95, 0.5, x + cs * k, D, z - sn * k, { ry: r }); inner.block(Math.abs(cs) * 1.8 + Math.abs(sn) * 0.5, 2, Math.abs(sn) * 1.8 + Math.abs(cs) * 0.5, x, 0, z); }
  for (const [x, z] of [[18.2, 205.5], [17.3, 206.2], [-18.4, 190]]) inner.prop("wine_barrel_01", x, D, z, rnd() * 6, 1, [0.7, 1, 0.7]);
  inner.prop("wooden_crate_01", 14, D, 212.8, 0.1, 1, [0.8, 0.5, 0.5]); inner.prop("plastic_crate_02", 17, D, 212.6, 0.5, 1, [0.5, 0.4, 0.5]); inner.prop("lifebuoy", 19.86, D + 0.15, 196, -Math.PI / 2, 0.95); inner.prop("lifebuoy", -19.86, D + 0.15, 196, Math.PI / 2, 0.95); inner.prop("treasure_chest", -17.6, D, 211.8, 2.5, 0.9, [0.9, 0.6, 0.6]);
  inner.add(m.darkWood, new THREE.CylinderGeometry(0.008, 0.024, 3.4, 6).translate(0, 1.7, 0), 16.4, D + 0.7, 213.4, 0.4, 0.85); inner.box(m.metal, 0.08, 0.9, 0.08, 16.4, D, 213.4);
  inner.prop("outdoor_table_chair_set_01", -11, D, 187.5, 0.6, 1.05, [1, 0.8, 1.2]); inner.prop("outdoor_table_chair_set_01", -14.6, D, 190.4, 2, 1.05, [1, 0.8, 1.2]);
  // Ticket hut for the wheel
  b.box(m.teal, 2.2, 1.05, 1.8, 6.4, D, 188, { solid: true }); for (const [x, z] of [[-1, -0.8], [1, -0.8], [-1, 0.8], [1, 0.8]]) b.box(m.white, 0.1, 1.4, 0.1, 6.4 + x, D + 1.05, 188 + z); b.add(m.red, new THREE.ConeGeometry(1.9, 0.9, 4).rotateY(Math.PI / 4), 6.4, D + 2.9, 188); b.block(2.2, 3, 1.8, 6.4, D, 188);
  board(c.root, 1.9, 0.5, (q, W, H) => { q.fillStyle = "#fff"; q.fillRect(0, 0, W, H); label(q, "BIG WHEEL", W / 2, H / 2, H * 0.62, "#b3122f", 900); }, 6.4, D + 2.18, 187.08, Math.PI, 0.4);
}

function board(root: THREE.Object3D, w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void, x: number, y: number, z: number, ry = 0, glow = 0.2) {
  const t = panelTexture(1024, Math.round((1024 * h) / w), draw);
  attach(root, { x: 0, z: 0, rot: 0 } as ShopPlan, new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissive: "#fff", emissiveMap: t, emissiveIntensity: glow, roughness: 0.7 })), x, y, z, ry);
}
function label(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, weight = 800) {
  c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = color; c.font = `${weight} ${size}px ${FONT}`; c.fillText(text, x, y);
}

/** Coconut palm: a leaning ringed trunk and arching fronds made of real leaflets. */
function palm(c: Chunk, m: Materials, x: number, z: number, h: number, rnd: () => number) {
  const y = Math.max(-0.3, sandHeight(z)) - 0.1, lean = (rnd() - 0.5) * 1.8, bend = 0.4 + rnd() * 0.9;
  c.b.at(x, y, z, rnd() * 6.28);
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.25, h * 0.35, bend * 0.2), new THREE.Vector3(lean * 0.65, h * 0.72, bend * 0.6), new THREE.Vector3(lean, h, bend)]);
  const trunk = new THREE.TubeGeometry(curve, 14, 0.15, 9), p = trunk.attributes.position as THREE.BufferAttribute, uv = trunk.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = uv.getX(i), q = curve.getPointAt(Math.min(1, t)), k = 1.3 - t * 0.55 + (t < 0.08 ? (0.08 - t) * 7 : 0); p.setXYZ(i, q.x + (p.getX(i) - q.x) * k, p.getY(i), q.z + (p.getZ(i) - q.z) * k); uv.setXY(i, uv.getY(i) * 1.2, t * h * 0.7); }
  trunk.computeVertexNormals();
  c.b.add(m.palmbark, trunk);
  const top = curve.getPoint(1), verts: number[] = [], fronds = 15;
  for (let f = 0; f < fronds; f++) {
    const a = (f / fronds) * Math.PI * 2 + rnd() * 0.3, rise = 0.95 - (f % 3) * 0.5, L = 2.5 + rnd() * 0.7, N = 19, cs = Math.cos(a), sn = Math.sin(a);
    const at = (t: number) => [cs * L * t * (1 - 0.13 * t), rise * L * t * 0.75 - L * 0.95 * t * t, sn * L * t * (1 - 0.13 * t)];
    for (let i = 1; i < N; i++) {
      const t = i / N, [px, py, pz] = at(t), [qx, qy, qz] = at(t + 0.055), w = 0.66 * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.1)) + 0.07;
      for (const s of [-1, 1]) { const ox = -sn * s * w + cs * w * 0.5, oz = cs * s * w + sn * w * 0.5; verts.push(px, py, pz, qx, qy, qz, px + ox, py - w * 0.42, pz + oz); }
    }
  }
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3)); leaf.setAttribute("uv", new THREE.Float32BufferAttribute(new Array((verts.length / 3) * 2).fill(0), 2));
  leaf.computeVertexNormals();
  c.b.add(m.palmLeaf, leaf, top.x, top.y, top.z);
  for (let i = 0; i < 5; i++) c.b.add(m.coconut, new THREE.SphereGeometry(0.13, 10, 8), top.x + Math.cos(i * 1.3) * 0.2, top.y - 0.14, top.z + Math.sin(i * 1.3) * 0.2);
  c.b.at(0, 0, 0).block(0.4, 3, 0.4, x, y, z);
}

function lighthouse(c: Chunk, m: Materials) {
  const { b } = c, x = -128, z = 176, rnd = seeded(31);
  b.at(0, 0, 0);
  for (let i = 0; i < 34; i++) { const a = rnd() * 6.28, r = rnd() * 11; b.prop("boulder_01", x + Math.cos(a) * r, -1.6 + (1 - r / 11) * 2, z + Math.sin(a) * r, rnd() * 6, 2.4 + rnd() * 3); }
  const y = 1.4, H = 19; b.cyl(m.concrete, 4.4, 2.6, x, y - 1.4, z, 4, 28);
  for (let i = 0; i < 6; i++) { const r = (k: number) => 2.5 - k * 0.17; b.cyl(i % 2 ? m.white : m.red, r(i), H / 6, x, y + 1.2 + (i * H) / 6, z, r(i + 1), 32); }
  b.cyl(m.metal, 2.2, 0.25, x, y + 1.2 + H, z, 2.2, 28); b.cyl(m.glass, 1.15, 1.9, x, y + 1.45 + H, z, 1.15, 20); b.cyl(m.bulbs, 0.4, 1.2, x, y + 1.7 + H, z, 0.4, 14); b.add(m.red, new THREE.ConeGeometry(1.6, 1.3, 24), x, y + 4 + H, z);
  for (let i = 0; i < 14; i++) { const a = (i / 14) * 6.283; b.cyl(m.metal, 0.03, 0.9, x + Math.cos(a) * 2.1, y + 1.45 + H, z + Math.sin(a) * 2.1, 0.03, 5); } b.add(m.metal, new THREE.TorusGeometry(2.1, 0.035, 6, 32), x, y + 2.35 + H, z, 0, Math.PI / 2);
  const beam = new THREE.Mesh(new THREE.ConeGeometry(5, 90, 24, 1, true).translate(0, -45, 0).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fff1c4", transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false }));
  beam.name = "beam"; beam.position.set(x, y + 2.4 + H, z);
  c.root.add(beam);
}

// ─── Water ───────────────────────────────────────────────────────────────

function sea(m: Materials) {
  const time = { value: 0 }, night = { value: 0 }, near = new THREE.PlaneGeometry(1600, 900, 160, 110).rotateX(-Math.PI / 2), p = near.attributes.position as THREE.BufferAttribute;
  // Rows are packed towards the shore, where the waves are seen up close.
  for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) + 450) / 900; p.setZ(i, 140 + t * t * 900); }
  const mat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.13, metalness: 0.02, transparent: true, normalMap: m.waterNormal, envMapIntensity: 0.95 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = time; s.uniforms.uNight = night;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nuniform float uTime; varying vec3 vSea;").replace("#include <begin_vertex>", `#include <begin_vertex>
      float far = smoothstep(152.0, 215.0, position.z);
      transformed.y += far * (sin(position.x * 0.09 + uTime * 0.8) * 0.16 + sin(position.z * 0.16 - uTime * 1.1 + position.x * 0.04) * 0.14);
      vSea = transformed;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
      uniform float uTime; uniform float uNight; varying vec3 vSea;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + 1.0), f.x), f.y); }`)
      .replace("#include <color_fragment>", `
      float q = max(0.0, vSea.z - 124.0) / 34.0;
      float swash = sin(uTime * 0.55 + noise(vec2(vSea.x * 0.05, 2.0)) * 5.0) * 0.07 + noise(vec2(vSea.x * 0.35, uTime * 0.12)) * 0.05;
      float depth = ${SEA_LEVEL.toFixed(2)} + swash - (0.1 - q * q * 0.9);
      vec3 water = mix(vec3(0.3, 0.72, 0.66), vec3(0.03, 0.34, 0.42), smoothstep(0.05, 2.4, depth));
      water = mix(water, vec3(0.012, 0.11, 0.2), smoothstep(3.0, 26.0, depth));
      float lace = noise(vSea.xz * 1.6 + vec2(uTime * 0.25, -uTime * 0.3)) * 0.6 + noise(vSea.xz * 4.3 - uTime * 0.2) * 0.4;
      float edge = (1.0 - smoothstep(0.0, 0.16, depth)) * smoothstep(0.3, 0.62, lace + 0.25 * (1.0 - smoothstep(0.0, 0.05, depth)));
      float line = sin((vSea.z - 151.0) * 0.62 + uTime * 0.75 + noise(vec2(vSea.x * 0.03, uTime * 0.05)) * 7.0);
      float breaker = smoothstep(0.93, 1.0, line) * smoothstep(0.42, 0.75, lace) * smoothstep(0.1, 0.5, depth) * (1.0 - smoothstep(1.4, 4.5, depth));
      float foam = clamp(edge + breaker * 0.85, 0.0, 1.0);
      diffuseColor.rgb = mix(water, vec3(0.95, 0.98, 1.0), foam) * mix(1.0, 0.24, uNight);
      diffuseColor.a = depth < 0.0 ? 0.0 : mix(mix(0.42, 0.97, smoothstep(0.0, 0.8, depth)), 0.92, foam);`)
      .replace("#include <normal_fragment_maps>", `
      vec3 n1 = texture2D(normalMap, vSea.xz / 21.0 + vec2(uTime * 0.011, uTime * 0.017)).xyz * 2.0 - 1.0;
      vec3 n2 = texture2D(normalMap, vSea.zx / 8.3 + vec2(-uTime * 0.023, uTime * 0.014)).xyz * 2.0 - 1.0;
      float calm = 0.55 / (1.0 + length(vViewPosition) * 0.008);
      vec3 wn = normalize(vec3((n1.x + n2.x) * calm, 1.6, (n1.y + n2.y) * calm));
      normal = normalize((viewMatrix * vec4(wn, 0.0)).xyz);`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = mix(roughness, 0.9, foam);");
  };
  const mesh = new THREE.Mesh(near, mat);
  mesh.position.y = SEA_LEVEL;
  mesh.receiveShadow = true;
  mesh.renderOrder = 1;
  mesh.frustumCulled = false;
  return { mesh, time, night };
}

// ─── Big wheel ───────────────────────────────────────────────────────────

function bigWheel(root: THREE.Object3D, m: Materials) {
  const { x, y, z, r, cabins } = WHEEL, group = new THREE.Group(), spin = new THREE.Group();
  group.position.set(x, y, z);
  const white: THREE.BufferGeometry[] = [], up = new THREE.Vector3(0, 1, 0);
  const rod = (a: THREE.Vector3, c: THREE.Vector3, w: number) => { const d = c.clone().sub(a), g = new THREE.CylinderGeometry(w, w, d.length(), 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.clone().normalize())).translate((a.x + c.x) / 2, (a.y + c.y) / 2, (a.z + c.z) / 2); return g; };
  const add = (list: THREE.BufferGeometry[], mat: THREE.Material, parent: THREE.Object3D) => { for (const g of merge(list)) { const o = new THREE.Mesh(g, mat); o.castShadow = true; o.receiveShadow = true; parent.add(o); } };
  for (const side of [-1.3, 1.3]) {
    white.push(new THREE.TorusGeometry(r, 0.13, 8, 72).translate(0, 0, side), new THREE.TorusGeometry(r * 0.82, 0.07, 6, 60).translate(0, 0, side));
    for (let i = 0; i < cabins * 2; i++) { const a = (i / (cabins * 2)) * Math.PI * 2; white.push(rod(new THREE.Vector3(0, 0, side * 0.7), new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, side), 0.035)); }
    for (let i = 0; i < cabins; i++) { const a = ((i + 0.5) / cabins) * Math.PI * 2, q = (i / cabins) * Math.PI * 2; white.push(rod(new THREE.Vector3(Math.sin(q) * r, Math.cos(q) * r, side), new THREE.Vector3(Math.sin(a) * r * 0.82, Math.cos(a) * r * 0.82, side), 0.04)); }
  }
  for (let i = 0; i < cabins; i++) { const a = (i / cabins) * Math.PI * 2; white.push(rod(new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, -1.35), new THREE.Vector3(Math.sin(a) * r, Math.cos(a) * r, 1.35), 0.07)); }
  white.push(new THREE.CylinderGeometry(0.75, 0.75, 3.2, 24).rotateX(Math.PI / 2));
  add(white, m.plane, spin);
  // Legs stay still
  const drop = -(y - PIER.deck);
  add([-1, 1].flatMap((s) => [rod(new THREE.Vector3(0, 0, s * 2.1), new THREE.Vector3(-7, drop, s * 3.4), 0.24), rod(new THREE.Vector3(0, 0, s * 2.1), new THREE.Vector3(7, drop, s * 3.4), 0.24), rod(new THREE.Vector3(-4, drop * 0.57, s * 2.85), new THREE.Vector3(4, drop * 0.57, s * 2.85), 0.12)]).concat(new THREE.CylinderGeometry(0.3, 0.3, 4.8, 16).rotateX(Math.PI / 2)), m.teal, group);
  // Coloured lamps around both rims
  const lampMat = new THREE.MeshBasicMaterial({ color: "#ffffff" }), N = cabins * 6, lamps = new THREE.InstancedMesh(new THREE.SphereGeometry(0.11, 8, 6), lampMat, N * 2), mt = new THREE.Matrix4();
  for (let i = 0; i < N * 2; i++) { const a = (i / N) * Math.PI * 2; lamps.setMatrixAt(i, mt.makeTranslation(Math.sin(a) * (r + 0.16), Math.cos(a) * (r + 0.16), i < N ? 1.42 : -1.42)); lamps.setColorAt(i, new THREE.Color("#fff")); }
  spin.add(lamps);
  // Cabins hang from the rim and stay upright
  const shell = [new THREE.CylinderGeometry(0.98, 0.86, 0.95, 16).translate(0, -1.75, 0), new THREE.CylinderGeometry(0.2, 1.08, 0.38, 16).translate(0, 0.0, 0)], posts: THREE.BufferGeometry[] = Array.from({ length: 6 }, (_, i) => new THREE.CylinderGeometry(0.02, 0.02, 1.3, 6).translate(Math.cos(i * 1.0472) * 0.92, -0.75, Math.sin(i * 1.0472) * 0.92));
  posts.push(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6).translate(0, 0.3, 0), new THREE.TorusGeometry(0.93, 0.028, 6, 24).rotateX(Math.PI / 2).translate(0, -1.27, 0));
  const colors = ["#e2495f", "#f0b90b", "#137a72", "#3d6fb0", "#e8731c", "#8a4f9e", "#3d8f5f"], cars = [merge(shell)[0], merge(posts)[0]].map((g, k) => { const o = new THREE.InstancedMesh(g, k ? m.plane : new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.1 }), cabins); o.castShadow = true; o.frustumCulled = false; if (!k) for (let i = 0; i < cabins; i++) o.setColorAt(i, new THREE.Color(colors[i % 7])); group.add(o); return o; });
  group.add(spin);
  root.add(group);
  const at = (i: number, t: number) => (i / cabins) * Math.PI * 2 + t * SPIN, tint = new THREE.Color(), beam = () => root.getObjectByName("beam") as THREE.Mesh | undefined;
  return {
    cabin: (i: number, t: number, out: THREE.Vector3) => out.set(x + Math.sin(at(i, t)) * r, y + Math.cos(at(i, t)) * r - 1.05, z),
    lowest: (t: number) => { let best = 0; for (let i = 1; i < cabins; i++) if (Math.cos(at(i, t)) < Math.cos(at(best, t))) best = i; return best; },
    update(t: number, night: number) {
      spin.rotation.z = -t * SPIN;
      for (let i = 0; i < cabins; i++) { const a = at(i, t); mt.makeTranslation(Math.sin(a) * r, Math.cos(a) * r - 0.4, 0); cars[0].setMatrixAt(i, mt); cars[1].setMatrixAt(i, mt); }
      cars[0].instanceMatrix.needsUpdate = cars[1].instanceMatrix.needsUpdate = true;
      for (let i = 0; i < N * 2; i++) lamps.setColorAt(i, tint.setHSL(((i % N) / N + t * 0.04) % 1, 0.9, 0.42).multiplyScalar(0.8 + night * (Math.sin(t * 3 + (i % N) * 0.5) * 0.35 + 0.35)));
      lamps.instanceColor!.needsUpdate = true;
      const light = beam();
      if (light) { light.rotation.y = t * 0.45; (light.material as THREE.MeshBasicMaterial).opacity = night * 0.11; light.visible = night > 0.05; }
    },
  };
}

function merge(list: THREE.BufferGeometry[]) {
  let n = 0;
  const flat = list.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of flat) n += g.attributes.position.count;
  const out = new THREE.BufferGeometry();
  for (const [name, size] of [["position", 3], ["normal", 3], ["uv", 2]] as const) { const a = new Float32Array(n * size); let o = 0; for (const g of flat) { a.set(g.attributes[name].array as Float32Array, o); o += g.attributes[name].count * size; } out.setAttribute(name, new THREE.BufferAttribute(a, size)); }
  return [out];
}

// ─── Boats and gulls ─────────────────────────────────────────────────────

function sailing(root: THREE.Object3D, m: Materials, rnd: () => number) {
  const hull = new THREE.CapsuleGeometry(0.9, 4.2, 6, 14).rotateX(Math.PI / 2).scale(1, 0.62, 1), sail = (w: number, h: number, dir: number) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.quadraticCurveTo(dir * w * 0.7, h * 0.32, 0, h); s.lineTo(0, 0); return new THREE.ShapeGeometry(s, 10).rotateY(-Math.PI / 2); };
  const cloth = new THREE.MeshStandardMaterial({ color: "#fbf8f0", side: THREE.DoubleSide, roughness: 0.9 }), list: { g: THREE.Group; r: number; a: number; v: number }[] = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group(), add = (geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; g.add(o); };
    add(hull, m.plane, 0, 0.15); add(new THREE.BoxGeometry(1.1, 0.35, 1.8), m.wood, 0, 0.75, -0.4); add(new THREE.CylinderGeometry(0.05, 0.07, 8, 8), m.metal, 0, 4.3, 0.5);
    add(sail(4.4, 6.8, -1), i % 3 === 1 ? m.red : cloth, 0, 1.3, 0.4); add(sail(3, 5.8, 1), cloth, 0, 1.2, 0.8);
    g.scale.setScalar(1.1 + rnd() * 0.5);
    root.add(g);
    list.push({ g, r: 60 + i * 34, a: rnd() * 6.28, v: (i % 2 ? 1 : -1) * (0.008 + rnd() * 0.006) });
  }
  return (t: number) => list.forEach(({ g, r, a, v }, i) => {
    const q = a + t * v;
    g.position.set(Math.cos(q) * r * 1.6 + (i % 2 ? 40 : -40), SEA_LEVEL + 0.12 + Math.sin(t * 0.9 + i) * 0.12, 330 + Math.sin(q) * r * 0.45);
    g.rotation.set(Math.sin(t * 0.7 + i) * 0.04, Math.atan2(-Math.sin(q) * 1.6 * v, Math.cos(q) * 0.45 * v), 0.1 + Math.sin(t * 0.8 + i * 2) * 0.05);
  });
}

function flock(root: THREE.Object3D, n: number, rnd: () => number) {
  const white = new THREE.MeshStandardMaterial({ color: "#f7f8f8", roughness: 0.85, side: THREE.DoubleSide }), grey = new THREE.MeshStandardMaterial({ color: "#aeb8c0", roughness: 0.85, side: THREE.DoubleSide });
  const body = new THREE.SphereGeometry(0.1, 12, 8).scale(0.85, 0.8, 2.3), wing = new THREE.BufferGeometry();
  wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.13, 0.34, 0.03, 0.1, 0, 0, -0.12, 0.34, 0.03, 0.1, 0.34, 0.03, -0.09, 0, 0, -0.12, 0.34, 0.03, 0.1, 0.78, -0.02, -0.12, 0.34, 0.03, -0.09], 3)); wing.computeVertexNormals();
  const b = new THREE.InstancedMesh(body, white, n), l = new THREE.InstancedMesh(wing, grey, n), r = new THREE.InstancedMesh(wing, grey, n);
  for (const o of [b, l, r]) { o.frustumCulled = false; root.add(o); }
  const birds = Array.from({ length: n }, () => ({ cx: (rnd() - 0.5) * 90, cz: 140 + rnd() * 60, r: 7 + rnd() * 20, h: 5 + rnd() * 11, v: (rnd() < 0.5 ? -1 : 1) * (0.22 + rnd() * 0.2), a: rnd() * 6.28 }));
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, "YXZ"), one = new THREE.Vector3(1.15, 1.15, 1.15), base = new THREE.Matrix4(), w = new THREE.Matrix4(), mirror = new THREE.Matrix4().makeScale(-1, 1, 1);
  return (t: number) => {
    birds.forEach((k, i) => {
      const a = k.a + t * k.v, glide = Math.sin(t * 0.5 + i * 1.7) > 0.1, flap = glide ? 0.14 : Math.sin(t * 10 + i) * 0.55;
      base.compose(pos.set(k.cx + Math.cos(a) * k.r, k.h + Math.sin(t * 0.6 + i) * 1.1, k.cz + Math.sin(a) * k.r), q.setFromEuler(e.set(0, Math.atan2(-Math.sin(a) * k.v, Math.cos(a) * k.v), -Math.sign(k.v) * 0.28)), one);
      b.setMatrixAt(i, base);
      r.setMatrixAt(i, w.copy(base).multiply(new THREE.Matrix4().makeRotationZ(flap)));
      l.setMatrixAt(i, w.copy(base).multiply(mirror).multiply(new THREE.Matrix4().makeRotationZ(flap)));
    });
    b.instanceMatrix.needsUpdate = l.instanceMatrix.needsUpdate = r.instanceMatrix.needsUpdate = true;
  };
}
