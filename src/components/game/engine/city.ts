import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { PLACES } from "@/lib/game/data";
import { Batch, metricBox, type Box } from "./batch";
import { COUNTER_Z, CURB, HALF_BLOCK, LOT, PITCH, SHOPS, type ShopPlan } from "./layout";
import { panelTexture, type Materials } from "./materials";

export type City = { colliders: Box[]; lamps: THREE.Vector3[]; water: THREE.Object3D };

/** Small seeded random so the city is identical on every visit. */
function seeded(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

const FLOOR = 3.4, GROUND = 4.1;

export async function buildCity(scene: THREE.Scene, m: Materials, rich: boolean): Promise<City> {
  const b = new Batch(), rnd = seeded(20261);
  const root = new THREE.Group();
  scene.add(root);
  const lamps: THREE.Vector3[] = [];

  roads(b, m);
  for (let bx = -1; bx <= 1; bx++) for (let bz = -1; bz <= 1; bz++) {
    const cx = bx * PITCH, cz = bz * PITCH;
    b.at(cx, 0, cz);
    b.box(m.curb, HALF_BLOCK * 2, CURB - 0.01, HALF_BLOCK * 2, 0, 0, 0);
    b.add(m.pavement, metricBox(HALF_BLOCK * 2 - 0.4, 0.01, HALF_BLOCK * 2 - 0.4, 3), 0, CURB - 0.005, 0);
    for (const side of [0, 1, 2, 3]) for (const k of [-18, 0, 18]) {
      const along = k + (side % 2 ? 4 : -4), edge = HALF_BLOCK - 0.7;
      const [lx, lz] = side === 0 ? [along, edge] : side === 1 ? [edge, along] : side === 2 ? [along, -edge] : [-edge, along];
      streetLamp(b, m, lx, lz, (side * Math.PI) / 2);
      lamps.push(new THREE.Vector3(cx + lx, 4.6, cz + lz));
    }
    if (bx === 0 && bz === 0) {
      park(b, m);
      for (const k of [-19, -10.5, 10.5, 19]) for (const [x, z, rot] of [[2.7, k, -Math.PI / 2], [k, -2.7, 0]]) {
        streetLamp(b, m, x, z, rot);
        lamps.push(new THREE.Vector3(x, 4.6, z));
      }
    }
    else blockTowers(b, m, bx, bz, rnd);
  }
  skyline(b, m, rnd);
  for (const s of SHOPS) shop(b, m, s, root, rnd);
  b.at(0, 0, 0);
  b.build(root, new Set([m.asphalt, m.pavement, m.grass, m.path, m.paint, m.paintYellow, m.ceilingLight]));

  const colliders = b.colliders;
  await trees(root, colliders, rnd, rich);
  const water = fountain(root, m);
  return { colliders, lamps, water };
}

function roads(b: Batch, m: Materials) {
  const L = 420;
  b.at(0, 0, 0).add(m.asphalt, metricBox(L, 0.02, L, 5), 0, -0.01, 0);
  const line = (w: number, d: number, x: number, z: number, mat: THREE.Material) => b.add(mat, new THREE.PlaneGeometry(w, d), x, 0.012, z, 0, -Math.PI / 2);
  for (const r of [-105, -35, 35, 105]) {
    for (let t = -112; t <= 112; t += 5) {
      if ([-105, -35, 35, 105].some((q) => Math.abs(t - q) < 9)) continue;
      line(0.16, 2.4, r, t, m.paintYellow);
      line(2.4, 0.16, t, r, m.paintYellow);
    }
    for (const q of [-105, -35, 35, 105]) for (let i = -2; i <= 2; i++) for (const s of [-1, 1]) {
      line(0.55, 2.6, r + i * 1.15, q + s * 7.6, m.paint);
      line(2.6, 0.55, r + s * 7.6, q + i * 1.15, m.paint);
    }
  }
}

function streetLamp(b: Batch, m: Materials, x: number, z: number, rot: number) {
  b.cyl(m.metal, 0.09, 4.7, x, CURB, z, 0.06, 8);
  b.cyl(m.metal, 0.17, 0.5, x, CURB, z, 0.12, 8);
  const dx = Math.sin(rot) * 0.7, dz = Math.cos(rot) * 0.7;
  b.add(m.metal, new THREE.BoxGeometry(0.07, 0.07, 1.5), x + dx, 4.8, z + dz, rot);
  b.add(m.streetLamp, new THREE.BoxGeometry(0.26, 0.09, 0.6), x + dx * 1.7, 4.73, z + dz * 1.7, rot);
  b.block(0.24, 3, 0.24, x, 0, z);
}

function tower(b: Batch, m: Materials, x: number, z: number, w: number, d: number, floors: number, style: number, y = 0) {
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

/** Far buildings outside the walkable area. */
function skyline(b: Batch, m: Materials, rnd: () => number) {
  b.at(0, 0, 0);
  for (let i = -2; i <= 2; i++) for (const s of [-2, 2]) for (const k of [-1, 1]) {
    const h1 = 5 + Math.floor(rnd() * 12), h2 = 5 + Math.floor(rnd() * 12);
    tower(b, m, i * PITCH + k * 14, s * PITCH + Math.sign(s) * -10, 24, 24, h1, Math.floor(rnd() * 6), 0);
    tower(b, m, s * PITCH + Math.sign(s) * -10, i * PITCH + k * 14, 24, 24, h2, Math.floor(rnd() * 6), 0);
  }
  for (const s of [-1, 1]) {
    b.box(m.pavement, 420, CURB, 8, 0, 0, s * 115, { tile: 3 });
    b.box(m.pavement, 8, CURB, 420, s * 115, 0, 0, { tile: 3 });
  }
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

async function trees(root: THREE.Object3D, colliders: Box[], rnd: () => number, rich: boolean) {
  const spots: [number, number, number][] = [];
  for (let i = 0; i < 200 && spots.length < (rich ? 34 : 20); i++) {
    const x = (rnd() - 0.5) * 44, z = (rnd() - 0.5) * 44;
    if (Math.abs(x) < 4.5 || Math.abs(z) < 4.5 || Math.hypot(x, z) < 9.5) continue;
    if (Math.hypot(Math.abs(x) - 9, Math.abs(z) - 9) < 3.4 || spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 4)) continue;
    spots.push([x, z, 0.9 + rnd() * 0.45]);
  }
  // Street trees, clear of shop doors and lamps
  for (let bx = -1; bx <= 1; bx++) for (let bz = -1; bz <= 1; bz++) for (const k of [-13, 9, 23]) {
    if (!rich && k === 23) continue;
    const e = HALF_BLOCK - 0.9;
    spots.push([bx * PITCH + k, bz * PITCH + e, 0.62], [bx * PITCH + k, bz * PITCH - e, 0.62], [bx * PITCH + e, bz * PITCH + k, 0.62], [bx * PITCH - e, bz * PITCH + k, 0.62]);
  }
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const kinds = await Promise.all((["oak", "ash", "aspen"] as const).map((n) => loader.loadAsync(`/game/trees/${n}.glb`)));
  const buckets: THREE.Matrix4[][] = [[], [], []];
  spots.forEach(([x, z, size], i) => {
    const street = size === 0.62;
    const k = street ? 2 : i % 3;
    const s = (street ? 0.105 : 0.125) * (street ? 0.95 : size) * (0.9 + rnd() * 0.2);
    buckets[k].push(new THREE.Matrix4().compose(new THREE.Vector3(x, CURB, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * 6.28), new THREE.Vector3(s, s, s)));
    colliders.push({ x0: x - 0.22, x1: x + 0.22, y0: 0, y1: 3, z0: z - 0.22, z1: z + 0.22 });
  });
  kinds.forEach(({ scene }, k) => {
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || !buckets[k].length) return;
      const mat = mesh.material as THREE.MeshStandardMaterial;
      mat.roughness = 0.9; mat.metalness = 0;
      if (mat.name === "leaves") { mat.color.multiply(new THREE.Color(k === 2 ? "#c9d86a" : "#d8d07a")); mat.alphaTest = 0.45; mat.transparent = false; mat.side = THREE.DoubleSide; }
      const inst = new THREE.InstancedMesh(mesh.geometry, mat, buckets[k].length);
      buckets[k].forEach((t, i) => inst.setMatrixAt(i, t.clone().multiply(mesh.matrixWorld)));
      inst.castShadow = true; inst.receiveShadow = true; inst.frustumCulled = false;
      root.add(inst);
    });
  });
}

// ─── Shops ──────────────────────────────────────────────────────────────

function shop(b: Batch, m: Materials, s: ShopPlan, root: THREE.Object3D, rnd: () => number) {
  const info = PLACES.find((p) => p.id === s.id)!;
  const { w, d } = s, y = CURB, H = GROUND - 0.25;
  b.at(s.x, 0, s.z, s.rot);
  const outer = s.style === 1 || s.style === 2 ? m.brick : m.plaster;
  // Shell
  b.add(["market", "clinic", "station", "police"].includes(s.id) ? m.marble : m.wood, metricBox(w - 0.2, 0.02, d - 0.1, ["market", "clinic", "station", "police"].includes(s.id) ? 3 : 2.4), 0, y + 0.01, -d / 2);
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
  tower(b, m, 0, -d / 2, w, d, s.floors, s.style, y + H);
  // Interior light panels
  for (let i = -1; i <= 1; i++) for (const z of [-0.28, -0.68]) b.box(m.ceilingLight, 1.3, 0.04, 0.35, (i * w) / 3.4, y + H - 0.17, d * z);
  sign(root, s, info, y + H - 0.48);
  if (["cafe", "clothes", "restaurant", "market"].includes(s.id)) {
    awning(root, s, info.color, y + 2.95);
    b.block(w - 1.4, 0.5, 1.6, 0, y + 2.55, 0.8); // keeps the camera from ending up inside the awning
  }
  b.block(Math.min(9, w * 0.62), 0.9, 0.3, 0, y + H - 0.9, 0.15);

  const f = y + 0.02;
  furniture(b, m, s, f, rnd);
  menuBoard(root, s, f);
}

function attach(root: THREE.Object3D, s: ShopPlan, o: THREE.Object3D, x: number, y: number, z: number, ry = 0) {
  const g = new THREE.Group();
  g.position.set(s.x, 0, s.z); g.rotation.y = s.rot;
  o.position.set(x, y, z); o.rotation.y = ry;
  g.add(o);
  root.add(g);
}

function sign(root: THREE.Object3D, s: ShopPlan, info: { en: string; color: string }, y: number) {
  const w = Math.min(9, s.w * 0.62), h = 0.72;
  const t = panelTexture(1024, Math.round((1024 * h) / w), (c, W, H) => {
    c.fillStyle = info.color; c.fillRect(0, 0, W, H);
    c.fillStyle = "#fff"; c.font = `800 ${H * 0.62}px "Be Vietnam Pro", system-ui, sans-serif`;
    c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(info.en, W / 2, H / 2 + 2);
  });
  const mat = new THREE.MeshStandardMaterial({ map: t, emissive: "#fff", emissiveMap: t, emissiveIntensity: 0.45, roughness: 0.5 });
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), mat);
  attach(root, s, mesh, 0, y + 0.02, 0.12);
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
  station: ["DEPARTURES", ["10:15  Seaview ...... Platform 2", "10:40  Riverton ..... Platform 1", "11:05  Hill Valley .. Platform 3"]],
};
function menuBoard(root: THREE.Object3D, s: ShopPlan, y: number) {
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
  attach(root, s, mesh, s.id === "restaurant" ? 3 : 0, y + 2.68, -s.d + 0.25);
}

function furniture(b: Batch, m: Materials, s: ShopPlan, y: number, rnd: () => number) {
  const { w, d, id } = s, back = -d + 0.2, cz = -d + COUNTER_Z;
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

  switch (id) {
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
  void LOT;
}
