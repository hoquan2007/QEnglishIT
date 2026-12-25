import * as THREE from "three";
import { PLACES } from "@/lib/game/data";
import type { DistrictId } from "@/lib/game/types";
import { Batch, metricBox } from "./batch";
import { attach, gable, kit, menuBoard, oldHouse, seeded, sign, streetLamp, tower, type Chunk } from "./city";
import { BUS_STOPS, CURB, PITCH, PROMENADE, SAND, SHOPS, WORLD, type ShopPlan } from "./layout";
import { panelTexture, type Materials } from "./materials";

// The buildings and squares outside the centre. Shops with ordinary fronts are in city.ts.

const FONT = '"Be Vietnam Pro", system-ui, sans-serif';
const plan = (id: string) => SHOPS.find((s) => s.id === id)!;
const place = (id: string) => PLACES.find((p) => p.id === id)!;
type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function buildDistricts(m: Materials, by: Record<DistrictId, Chunk>, rich: boolean) {
  const rnd = seeded(4711);
  square(by.oldtown, m, rnd, rich);
  museum(by.oldtown, m);
  school(by.campus, m, rnd);
  sports(by.campus, m, rnd);
  fire(by.campus, m, rnd);
  airport(by.airport, m);
  cinema(by.airport, m, rnd);
  site(by.airport, m, rnd);
  airfield(by.airport, m, rnd);

  // Houses behind the shops, and quiet corner blocks
  const at = (c: Chunk, i: number, j: number) => { c.b.at(i * PITCH, 0, j * PITCH); return c.b; };
  for (const i of [-1, 1]) {
    const b = at(by.oldtown, i, -2);
    for (const sz of [-1, 1]) { oldHouse(b, m, i * 5, sz * 12.6, 11, 22, 3, 2 + sz); oldHouse(b, m, i * 18.5, sz * 12.6, 13, 23, 4, 1 + i + sz); }
  }
  for (const [c, i] of [[by.campus, -2], [by.airport, 2]] as const) {
    const b = at(c, i, -2);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(b, m, sx * 13, sz * 13, 21 + rnd() * 2, 21 + rnd() * 2, 4 + Math.floor(rnd() * 6), Math.floor(rnd() * 6));
  }
  for (const sz of [-1, 1]) {
    block(at(by.campus, -2, 0), m, -17, sz * 13, 23, 23, 4 + sz, 1);
    block(at(by.campus, -2, 1), m, -16.5, sz * 13, 24, 23, 6 + sz, 4);
    block(at(by.airport, 2, 1), m, 16.5, sz * 13, 24, 23, 7 + sz, 3);
  }
  block(at(by.campus, -2, -1), m, -16, -13.5, 22, 23, 4, 2);

  for (const s of BUS_STOPS) shelter(by[place(s.place).district], m, s);
  for (const [id, x, z] of [["center", 27.4, -20], ["center", -27.6, 20], ["oldtown", -27.4, -116], ["oldtown", 27.4, -164], ["campus", -112.6, -22], ["airport", 112.6, -22], ["airport", 112.6, 88]] as const) {
    by[id].inner.at(0, 0, 0).prop("fire_hydrant", x, CURB, z, x, 1.1, [0.4, 0.8, 0.4]);
    by[id].inner.prop("metal_trash_can", x, CURB, z + 2.4, z, 0.95, [0.6, 0.9, 0.6]);
  }
}

/** Plain office or apartment tower with a dark glass ground floor. */
function block(b: Batch, m: Materials, x: number, z: number, w: number, d: number, floors: number, style: number) {
  b.box(m.marble, w + 0.1, 3.6, d + 0.1, x, CURB, z, { solid: true, tile: 4 });
  b.box(m.black, w * 0.86, 2.4, d + 0.24, x, CURB + 0.4, z);
  b.box(m.black, w + 0.24, 2.4, d * 0.86, x, CURB + 0.4, z);
  tower(b, m, x, z, w, d, floors, style, 3.6 + CURB);
}

/** Flat board with drawn text, placed in shop coordinates. */
function panel(root: THREE.Object3D, s: { x: number; z: number; rot: number }, w: number, h: number, draw: Draw, x: number, y: number, z: number, ry = 0, glow = 0.35, px = 1024) {
  const t = panelTexture(px, Math.round((px * h) / w), draw);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, emissive: "#fff", emissiveMap: t, emissiveIntensity: glow, roughness: 0.7 }));
  attach(root, s as ShopPlan, mesh, x, y, z, ry);
}
const text = (c: CanvasRenderingContext2D, lines: [string, number, number, string, number?][], x: number, align: CanvasTextAlign = "center") => {
  c.textAlign = align; c.textBaseline = "middle";
  for (const [t, y, size, color, weight = 800] of lines) { c.fillStyle = color; c.font = `${weight} ${size}px ${FONT}`; c.fillText(t, x, y); }
};

// ─── Large halls ─────────────────────────────────────────────────────────

type HallLook = { wall: THREE.Material; wallTile?: number; floor: THREE.Material; floorTile: number; inner: THREE.Material; door?: number; glass?: number; backGlass?: boolean; open?: boolean };
/** One tall room with real walls. `door` is half the width of the entrance, `glass` the height of the shop window. */
function hall(c: Chunk, m: Materials, s: ShopPlan, o: HallLook) {
  const { b } = c, { w, d } = s, y = CURB, H = s.h!, tile = o.wallTile ?? 2.5, door = o.door ?? 1.7, gh = o.glass ?? 3;
  b.at(s.x, 0, s.z, s.rot); c.inner.at(s.x, 0, s.z, s.rot);
  b.add(o.floor, metricBox(w - 0.1, 0.02, d, o.floorTile), 0, y + 0.01, -d / 2);
  const glassWall = (x0: number, x1: number, z: number, h: number) => {
    const n = Math.max(1, Math.round((x1 - x0) / 2.8)), step = (x1 - x0) / n;
    b.box(m.glass, x1 - x0, h - 0.3, 0.05, (x0 + x1) / 2, y + 0.3, z);
    b.box(m.metal, x1 - x0, 0.3, 0.2, (x0 + x1) / 2, y, z);
    for (let i = 0; i <= n; i++) b.box(m.metal, 0.09, h, 0.18, x0 + i * step, y, z);
    if (h > 4) b.box(m.metal, x1 - x0, 0.09, 0.14, (x0 + x1) / 2, y + h * 0.55, z);
    b.block(x1 - x0, h, 0.2, (x0 + x1) / 2, y, z);
  };
  if (o.backGlass) glassWall(-w / 2 + 0.2, w / 2 - 0.2, -d + 0.1, H);
  else { b.box(o.wall, w, H, 0.24, 0, y, -d + 0.12, { solid: true, tile }); b.box(o.inner, w - 0.5, H - 0.1, 0.02, 0, y, -d + 0.255, { tile: 2.5 }); }
  for (const k of [-1, 1]) {
    b.box(o.wall, 0.24, H, d, k * (w / 2 - 0.12), y, -d / 2, { solid: true, tile });
    b.box(o.inner, 0.02, H - 0.1, d - 0.5, k * (w / 2 - 0.255), y, -d / 2, { tile: 2.5 });
    if (!o.open) { b.box(o.wall, 0.8, H, 0.4, k * (w / 2 - 0.4), y, -0.2, { solid: true, tile }); glassWall(k > 0 ? door : -w / 2 + 0.8, k > 0 ? w / 2 - 0.8 : -door, -0.12, gh); }
  }
  if (!o.open && H > gh + 0.05) b.box(o.wall, w, H - gh, 0.36, 0, y + gh, -0.18, { tile });
  b.box(m.white, w - 0.1, 0.1, d - 0.1, 0, y + H - 0.1, -d / 2);
  b.box(m.roof, w + 0.4, 0.4, d + 0.4, 0, y + H, -d / 2);
  b.block(w, 40, d, 0, y + H - 0.1, -d / 2); // keeps the camera below the ceiling
  const nx = Math.round(w / 5), nz = Math.round(d / 5);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) b.box(m.ceilingLight, 1.5, 0.04, 0.4, ((i + 0.5) / nx - 0.5) * (w - 2), y + H - 0.15, -((k + 0.5) / nz) * (d - 1) - 0.5);
  return y + 0.02;
}

// ─── Old Town ────────────────────────────────────────────────────────────

function square(c: Chunk, m: Materials, rnd: () => number, rich: boolean) {
  const { b, inner } = c, y = CURB;
  b.at(0, 0, -140); inner.at(0, 0, -140);
  // Monument
  b.cyl(m.marble, 2.9, 0.22, 0, y, 11, 2.8, 40); b.cyl(m.marble, 2.3, 0.22, 0, y + 0.22, 11, 2.2, 40);
  b.box(m.sandstone, 1.9, 1.7, 2.7, 0, y + 0.44, 11, { tile: 2 }); b.box(m.marble, 2.2, 0.16, 3, 0, y + 2.14, 11);
  b.block(3.4, 4, 3.4, 0, 0, 11);
  b.prop("horse_statue_01", 0, y + 2.28, 11, -Math.PI / 2, 14);
  panel(c.detail, { x: 0, z: -140, rot: 0 }, 1.3, 0.75, (g, W, H) => { g.fillStyle = "#6b4a1c"; g.fillRect(0, 0, W, H); g.strokeStyle = "#d9b36a"; g.lineWidth = 16; g.strokeRect(20, 20, W - 40, H - 40); text(g, [["THE WHITE HORSE", H * 0.36, 100, "#f6e3b8"], ["for the people of the city, 1890", H * 0.66, 54, "#f6e3b8", 500]], W / 2); }, 0, y + 1.35, 12.37, 0, 0.1);

  // Market stalls: awning, table, crates of produce
  const stall = (x: number, z: number, rot: number, color: THREE.Material, goods: string[], kind: "fruit" | "bread" | "antiques") => {
    b.at(x, 0, z - 0, rot); inner.at(x, 0, z, rot);
    for (const [px, pz, ph] of [[-1.75, -1.2, 2.7], [1.75, -1.2, 2.7], [-1.75, 1.15, 2.25], [1.75, 1.15, 2.25]]) b.box(m.darkWood, 0.08, ph, 0.08, px, y, pz);
    for (let i = 0; i < 9; i++) b.add(i % 2 ? m.cream : color, new THREE.BoxGeometry(0.43, 0.035, 2.95), -1.72 + i * 0.43, y + 2.52, 0.05, 0, 0.19);
    for (let i = 0; i < 9; i++) b.add(i % 2 ? m.cream : color, new THREE.BoxGeometry(0.43, 0.26, 0.03), -1.72 + i * 0.43, y + 2.13, 1.5);
    b.box(m.wood, 3.5, 0.06, 1.15, 0, y + 0.82, 0.25, { tile: 2 }); b.box(color, 3.5, 0.62, 0.03, 0, y + 0.2, 0.82);
    for (const k of [-1.6, 1.6]) b.box(m.darkWood, 0.09, 0.82, 0.9, k, y, 0.25);
    b.block(3.5, 1, 1.15, 0, y, 0.25);
    if (kind === "fruit") goods.forEach((g, i) => {
      const cx = -1.3 + i * 0.65;
      inner.prop("plastic_crate_02", cx, y + 0.94, 0.3, Math.PI / 2, 1.15, undefined, 0, 0.2);
      for (let n = 0; n < (rich ? 28 : 16); n++) { const z = 0.09 + (Math.floor(n / 4) % 4) * 0.14 + rnd() * 0.03; inner.prop(g, cx - 0.17 + (n % 4) * 0.115 + rnd() * 0.02, y + 1.08 + (0.3 - z) * 0.2 + Math.floor(n / 16) * 0.075, z, rnd() * 6.3, g === "bananas" ? 0.9 : 1.15); }
    });
    else if (kind === "bread") {
      for (let i = 0; i < 4; i++) { inner.prop("wicker_basket_01", -1.25 + i * 0.83, y + 0.88, 0.25, 0, 1.9); for (let n = 0; n < 7; n++) inner.prop(i % 2 ? "croissant" : "hamburger_buns", -1.47 + i * 0.83 + (n % 3) * 0.2, y + 1 + (n > 5 ? 0.09 : 0), 0.12 + Math.floor((n % 6) / 3) * 0.24, rnd() * 6, 1.5); }
    } else goods.forEach((g, i) => inner.prop(g, -1.35 + (i * 2.7) / Math.max(1, goods.length - 1), y + 0.88, 0.2 + (i % 2) * 0.2, 0.3 - i * 0.2, ({ carved_wooden_elephant: 3, camera_01: 1.4, boombox: 0.8, antique_ceramic_vase_01: 1.1, brass_vase_01: 0.8 } as Record<string, number>)[g] ?? 1));
    for (const [px, r] of [[-1.3, 0.2], [1.35, 1]]) inner.prop("wooden_crate_01", px, y, -0.75, r, 0.85);
  };
  const W0 = 0, Z = -140;
  stall(-10, Z + 18.6, 0, m.red, ["food_apple_01", "food_lime_01", "lemon", "food_pomegranate_01", "bananas"], "fruit");
  stall(-17, Z + 18.6, 0, m.fabricGreen, ["yellow_onion", "food_avocado_01", "food_lime_01", "food_apple_01", "lemon"], "fruit");
  stall(10, Z + 18.6, 0, m.orange, [], "bread");
  stall(17, Z + 18.6, 0, m.fabricBlue, ["antique_ceramic_vase_01", "carved_wooden_elephant", "brass_vase_01", "camera_01", "boombox"], "antiques");
  stall(-19, Z + 7.5, Math.PI / 2, m.yellow, ["lemon", "bananas", "food_pomegranate_01", "food_apple_01", "food_avocado_01"], "fruit");
  stall(19, Z + 7.5, -Math.PI / 2, m.fabricRed, ["television_01", "brass_vase_01", "television_02", "antique_ceramic_vase_01"], "antiques");
  b.at(W0, 0, Z); inner.at(W0, 0, Z);

  for (const [x, z, r] of [[-12.6, 17, 0.4], [-7.6, 17.4, 1.2], [7.4, 17.2, 0], [21.4, 16.6, 2]]) inner.prop("wine_barrel_01", x, y, z, r, 1, [0.7, 0.9, 0.7]);
  inner.prop("coffeecart_01", 8.6, y, 5.6, -0.5, 1, [1.8, 1.4, 1.1]);
  for (const [x, z, r] of [[11.5, 8, 0.4], [14, 4.4, 1.3], [-11.5, 7, 2.2], [-14.2, 3.4, 0.2]]) inner.prop("outdoor_table_chair_set_01", x, y, z, r, 1.05, [1, 0.8, 1.2]);
  for (const s of [-1, 1]) for (const z of [22.5, 14, 1]) { inner.prop("planter_box_01", s * 4.6, y, z, Math.PI / 2, 1.7, [0.7, 0.7, 1.5]); bush(inner, m, s * 4.6, y + 0.62, z, rnd); }
  // Strings of warm bulbs across the square
  const posts: [number, number][] = [[-5, 20], [5, 20], [-14, 13], [14, 13], [-5, 3], [5, 3], [-22, 2], [22, 2]];
  for (const [x, z] of posts) { b.cyl(m.metal, 0.07, 4.9, x, y, z, 0.05, 8); b.block(0.2, 3, 0.2, x, 0, z); }
  const links = [[0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [4, 5], [2, 6], [3, 7], [4, 6], [5, 7], [0, 4], [1, 5]];
  for (const [p, q] of links) {
    const [x0, z0] = posts[p], [x1, z1] = posts[q], len = Math.hypot(x1 - x0, z1 - z0), n = Math.round(len / 1.1);
    for (let i = 1; i < n; i++) {
      const t = i / n, sag = 4 * t * (1 - t) * len * 0.055;
      b.add(m.bulbs, new THREE.SphereGeometry(0.075, 8, 6), x0 + (x1 - x0) * t, y + 4.72 - sag, z0 + (z1 - z0) * t);
    }
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0, y + 4.86, z0), new THREE.Vector3((x0 + x1) / 2, y + 4.86 - len * 0.11, (z0 + z1) / 2), new THREE.Vector3(x1, y + 4.86, z1));
    b.add(m.black, new THREE.TubeGeometry(curve, 12, 0.012, 4));
  }
}

function bush(b: Batch, m: Materials, x: number, y: number, z: number, rnd: () => number) {
  for (let i = 0; i < 16; i++) {
    const px = x + (rnd() - 0.5) * 0.4, pz = z + (i / 15 - 0.5) * 1.25, h = rnd() * 0.16;
    b.add(m.leaf, new THREE.IcosahedronGeometry(0.17, 0), px, y + h, pz, rnd() * 3);
    if (i % 2) b.add(m.flower[i % 4], new THREE.SphereGeometry(0.055, 6, 5), px + 0.05, y + h + 0.17, pz);
  }
}

function museum(c: Chunk, m: Materials) {
  const s = plan("museum"), { b, inner } = c, f = hall(c, m, s, { wall: m.sandstone, wallTile: 2.2, floor: m.parquet, floorTile: 2.4, inner: m.walls.library, door: 2, glass: 4 }), y = CURB, H = s.h!;
  // Portico with columns and a pediment
  b.add(m.marble, metricBox(29, 0.03, 6, 3), 0, y + 0.012, 3);
  for (const x of [-12.6, -7.8, -3.2, 3.2, 7.8, 12.6]) {
    b.box(m.marble, 1.25, 0.22, 1.25, x, y, 4.6); b.cyl(m.white, 0.5, 5.7, x, y + 0.22, 4.6, 0.41, 24); b.box(m.marble, 1.2, 0.26, 1.2, x, y + 5.9, 4.6);
    b.block(1, 6, 1, x, 0, 4.6);
  }
  b.box(m.sandstone, 28.4, 1, 6.2, 0, y + 6.15, 2.6, { tile: 2.2 }); b.block(28.4, 6, 6.2, 0, y + 6.1, 2.6);
  const tri = new THREE.Shape([new THREE.Vector2(-14.8, 0), new THREE.Vector2(14.8, 0), new THREE.Vector2(0, 3.5)]);
  b.add(m.sandstone, new THREE.ExtrudeGeometry(tri, { depth: 6, bevelEnabled: false }).translate(0, 0, -3), 0, y + 7.15, 2.6);
  b.add(m.marble, new THREE.TorusGeometry(0.95, 0.12, 10, 32), 0, y + 8.35, 5.68); b.add(m.gold, new THREE.CylinderGeometry(0.85, 0.85, 0.06, 32), 0, y + 8.35, 5.62, 0, Math.PI / 2);
  b.box(m.sandstone, s.w + 0.8, 1.2, s.d + 0.8, 0, y + H + 0.3, -s.d / 2, { tile: 2.2 });
  sign(c.root, s, { en: "CITY MUSEUM", color: "#5a3a1a" }, y + 6.62, 11, 0.8, 5.76);
  for (const k of [-1, 1]) panel(c.root, s, 1.7, 4.2, (g, W, h) => {
    g.fillStyle = k < 0 ? "#12374a" : "#6a1f2b"; g.fillRect(0, 0, W, h);
    text(g, k < 0 ? [["TREASURES", h * 0.3, 74, "#fff"], ["OF THE SEA", h * 0.36, 74, "#fff"], ["Now open", h * 0.8, 50, "#ffd97a"]] : [["OUR CITY", h * 0.3, 82, "#fff"], ["IN PAINTINGS", h * 0.36, 62, "#fff"], ["Photos allowed", h * 0.8, 46, "#ffd97a"]], W / 2);
    g.strokeStyle = "#ffd97a"; g.lineWidth = 8; g.beginPath(); g.arc(W / 2, h * 0.58, W * 0.2, 0, 7); g.stroke();
  }, k * 10.2, y + 3.4, 0.25, 0, 0.18, 512);

  const plaque = (x: number, z: number, title: string, line: string, ry = 0) => {
    inner.box(m.metal, 0.05, 0.95, 0.05, x, f, z);
    panel(c.detail, s, 0.62, 0.34, (g, W, h) => { g.fillStyle = "#f6f1e6"; g.fillRect(0, 0, W, h); text(g, [[title, h * 0.36, 82, "#3b2a16"], [line, h * 0.68, 48, "#5c4a33", 500]], W / 2); }, x, f + 1.08, z + 0.03, ry, 0.25, 768);
  };
  const stand = (x: number, z: number, w: number, d: number, h: number, mat: THREE.Material = m.marble) => { inner.box(mat, w, h, d, x, f, z, { solid: true, tile: 2 }); inner.box(m.white, w + 0.1, 0.06, d + 0.1, x, f + h, z); return f + h + 0.06; };
  const glassCase = (x: number, y0: number, z: number, w: number, h: number, d: number) => { inner.box(m.glass, w, h, d, x, y0, z); inner.block(w, h, d, x, y0, z); };
  // Desk
  inner.box(m.darkWood, 2, 1, 0.65, -5.6, f, -3.2, { solid: true, tile: 2 }); inner.box(m.marble, 2.1, 0.05, 0.75, -5.6, f + 1, -3.2);
  for (let i = 0; i < 8; i++) inner.box(m.goods[i % 7], 0.15, 0.05 + (i % 3) * 0.03, 0.21, -6.4 + i * 0.22, f + 1.05, -3.1);
  // Exhibits
  let t = stand(-9.6, -9.4, 4.4, 1.7, 0.95, m.darkWood);
  inner.prop("dutch_ship_medium", -9.6, t, -9.4, 0, 0.15); glassCase(-9.6, t, -9.4, 4.2, 3.9, 1.5); plaque(-6.9, -8.5, "The Sea Star, 1642", "She carried spices for eight months");
  t = stand(9.6, -9.4, 2.4, 1.7, 0.8, m.darkWood);
  inner.prop("treasure_chest", 9.6, t, -9.4, 0, 1.35); glassCase(9.6, t, -9.4, 2.2, 1.3, 1.5); plaque(7.7, -8.5, "The Letter Chest", "Found by divers in the bay");
  t = stand(0, -15.4, 2.6, 2.6, 0.7); inner.prop("gothic_statue", 0, t, -15.4, 0, 1.55); plaque(1.9, -13.7, "The Old King", "Bronze, about 1510");
  const busts: [string, number, number, number, string, string][] = [["lion_head", -4.8, -12.8, 1.9, "The Lion", "Bronze, 1874"], ["horse_head", 4.8, -12.8, 1.9, "The Runner", "Bronze, 1902"], ["marble_bust_01", -13.4, -15.8, 1.5, "A Young Man", "Marble, 2nd century"], ["bronze_whale_statue", 13.4, -15.8, 0.95, "The Whale", "Bronze, 1951"], ["bronze_shark_statue", 13.6, -4, 1.7, "The Hunter", "Bronze, 1968"], ["antique_ceramic_vase_01", -13.6, -4, 1.9, "Blue Flowers", "Painted by hand"]];
  for (const [name, x, z, size, title, line] of busts) { t = stand(x, z, 1.1, 1.1, 1.05); inner.prop(name, x, t, z, x < 0 ? 0.35 : -0.35, size); plaque(x + (x < 0 ? 0.95 : -0.95), z + 0.8, title, line); }
  inner.prop("cannon_01", 5.4, f, -5, 0.5, 1.15, [2, 1, 2.4]); plaque(3.6, -4.1, "Ship's Cannon", "It weighs 900 kilos");
  for (const [k, ry] of [[-1, Math.PI / 2], [1, -Math.PI / 2]]) for (let i = 0; i < 4; i++) {
    inner.prop(i % 2 ? "fancy_picture_frame_02" : "fancy_picture_frame_01", k * (s.w / 2 - 0.32), f + 1.5, -3.6 - i * 4.4, ry, i % 2 ? 2.1 : 3.1);
    inner.box(m.lampWarm, 0.08, 0.06, 0.7, k * (s.w / 2 - 0.55), f + 3.5, -3.6 - i * 4.4);
  }
  for (const x of [-7.4, 7.4]) for (const q of [-0.7, 0.7]) inner.prop("kite_shield", x + q, f + 2, -s.d + 0.36, 0, 1.25);
  for (const x of [-4.4, 4.4]) { inner.box(m.leather, 2, 0.12, 0.7, x, f + 0.4, -7.6); for (const k of [-0.85, 0.85]) inner.box(m.darkWood, 0.1, 0.4, 0.6, x + k, f, -7.6); inner.block(2, 0.5, 0.7, x, f, -7.6); }
}

// ─── Campus ──────────────────────────────────────────────────────────────

function school(c: Chunk, m: Materials, rnd: () => number) {
  const s = plan("school"), { b, inner } = c, f = hall(c, m, s, { wall: m.brick, floor: m.wood, floorTile: 2.4, inner: m.cream, door: 1.5, glass: 2.9 }), y = CURB, H = s.h!, { w, d } = s;
  tower(b, m, 0, -d / 2, w, d, s.floors, s.style, y + H + 0.3);
  gable(b, m, 0, y + H + 0.3 + s.floors * 3.4, -d / 2, w, d, 4.2, m.brick);
  // Bell gable over the door
  b.box(m.brick, 7, s.floors * 3.4 + 2, 0.7, 0, y + H, 0.3, { tile: 2.5 }); gable(b, m, 0, y + H + s.floors * 3.4 + 2, 0.3, 7, 1.2, 1.4, m.brick);
  b.add(m.white, new THREE.CylinderGeometry(1.15, 1.15, 0.12, 40), 0, y + H + 6.6, 0.7, 0, Math.PI / 2); b.add(m.darkWood, new THREE.TorusGeometry(1.15, 0.11, 8, 40), 0, y + H + 6.6, 0.75);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; b.add(m.black, new THREE.BoxGeometry(0.07, 0.2, 0.03), Math.sin(a) * 0.93, y + H + 6.6 + Math.cos(a) * 0.93, 0.78, 0, 0, -a); }
  b.add(m.black, new THREE.BoxGeometry(0.08, 0.62, 0.03).translate(0, 0.28, 0), 0, y + H + 6.6, 0.8, 0, 0, -1.1); b.add(m.black, new THREE.BoxGeometry(0.05, 0.88, 0.03).translate(0, 0.4, 0), 0, y + H + 6.6, 0.82, 0, 0, 0.35);
  sign(c.root, s, { en: "MAPLE SCHOOL", color: "#7a2e14" }, y + H - 0.55, 8.4, 0.8, 0.2);

  // Classroom
  panel(c.detail, s, 7.4, 2.05, (g, W, h) => {
    g.fillStyle = "#1f3b30"; g.fillRect(0, 0, W, h);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.03})`; g.fillRect(Math.random() * W, Math.random() * h, 60, 6); }
    text(g, [["Today: asking politely", h * 0.17, 66, "#fff7dd", 700]], W / 2);
    text(g, [["Can I have…?   →  friendly", h * 0.4, 50, "#e9f3ea", 500], ["Could I have…?  →  polite", h * 0.58, 50, "#e9f3ea", 500], ["Would you mind…?  →  very polite", h * 0.76, 50, "#ffd9a0", 500]], W * 0.08, "left");
  }, 0, f + 2.05, -d + 0.34, 0, 0.3, 1536);
  inner.box(m.darkWood, 7.7, 0.12, 0.12, 0, f + 0.95, -d + 0.34); for (const k of [-3.8, 3.8]) inner.box(m.darkWood, 0.12, 2.3, 0.08, k, f + 0.95, -d + 0.32);
  inner.box(m.wood, 2.2, 0.06, 0.85, -2.6, f + 0.76, -d + 2.3); for (const k of [-1, 1]) inner.box(m.darkWood, 0.08, 0.76, 0.75, -2.6 + k, f, -d + 2.3); inner.block(2.2, 0.8, 0.85, -2.6, f, -d + 2.3);
  inner.prop("classic_laptop", -2.9, f + 0.82, -d + 2.3, Math.PI, 0.6); inner.prop("food_apple_01", -1.9, f + 0.82, -d + 2.4, 0, 1);
  for (const x of [-6.6, -3.6, 3.6, 6.6]) for (const z of [-8.8, -6.5, -4.2]) { inner.prop("schooldesk_01", x, f, z, Math.PI, 0.86, [0.6, 0.7, 0.5]); inner.prop("schoolchair_01", x, f, z + 0.72, Math.PI, 0.86, [0.4, 0.8, 0.3]); }
  const { shelf, plant } = kit(inner, m, s, f, rnd);
  shelf(-w / 2 + 1, -7, 8, Math.PI / 2, "books", 2.1); shelf(-11.4, -d + 0.6, 4, 0, "books", 2.1);
  // Lockers and a globe
  for (let i = 0; i < 14; i++) { inner.box(i % 2 ? m.teal : m.navy, 0.5, 1.9, 0.56, w / 2 - 0.6, f, -2 - i * 0.6); inner.box(m.chrome, 0.02, 0.14, 0.04, w / 2 - 0.87, f + 1, -2.2 - i * 0.6); }
  inner.block(0.6, 1.9, 8.6, w / 2 - 0.6, f, -6);
  inner.box(m.wood, 1.1, 0.8, 1.1, 10.8, f, -d + 1.4, { solid: true }); inner.cyl(m.gold, 0.18, 0.1, 10.8, f + 0.8, -d + 1.4); inner.add(m.screen, new THREE.SphereGeometry(0.3, 24, 16), 10.8, f + 1.22, -d + 1.4); inner.add(m.gold, new THREE.TorusGeometry(0.34, 0.018, 6, 32), 10.8, f + 1.22, -d + 1.4, 0, 0, 0.4);
  for (let i = 0; i < 5; i++) inner.add(m.leaf, new THREE.SphereGeometry(0.09 + (i % 3) * 0.03, 8, 6), 10.8 + Math.sin(i * 2) * 0.23, f + 1.22 + Math.cos(i * 1.7) * 0.18, -d + 1.4 + Math.cos(i * 2) * 0.2);
  for (const [k, title, line, bg] of [[-1, "READ. SPEAK. SMILE.", "Mistakes help you learn", "#c2410c"], [1, "THE CITY IS YOUR CLASSROOM", "Talk to three new people today", "#0f766e"]] as const) panel(c.detail, s, 3.4, 1.3, (g, W, h) => { g.fillStyle = bg; g.fillRect(0, 0, W, h); text(g, [[title, h * 0.4, 58, "#fff"], [line, h * 0.68, 44, "#ffe9c7", 500]], W / 2); }, k * 11.4, f + 2.8, -d + 0.34, 0, 0.25);
  plant(-9, -1); plant(9, -1);

  // Yard
  b.at(-140, 0, 0); inner.at(-140, 0, 0);
  for (const k of [-1, 1]) { b.add(m.grass, metricBox(12, 0.02, 21, 5), 18.4, y + 0.012, k * 14); b.box(m.hedge, 0.6, 0.7, 20, 24.4, y, k * 14, { solid: true, tile: 1.2 }); c.trees.push([-140 + 17, k * 22, 0.85, 0], [-140 + 21, k * 11.5, 0.8, 1]); }
  b.cyl(m.chrome, 0.07, 9.5, 21.5, y, 6, 0.045, 10); b.block(0.2, 3, 0.2, 21.5, 0, 6); b.add(m.gold, new THREE.SphereGeometry(0.12, 12, 8), 21.5, y + 9.55, 6);
  panel(c.root, { x: -140, z: 0, rot: Math.PI / 2 }, 2.4, 1.5, (g, W, h) => {
    // An open book on blue
    g.fillStyle = "#1f3a68"; g.fillRect(0, 0, W, h); g.fillStyle = "#ffffff";
    for (const k of [-1, 1]) { g.beginPath(); g.moveTo(W / 2 + k * 3, h * 0.36); g.quadraticCurveTo(W / 2 + k * W * 0.14, h * 0.24, W / 2 + k * W * 0.26, h * 0.34); g.lineTo(W / 2 + k * W * 0.26, h * 0.7); g.quadraticCurveTo(W / 2 + k * W * 0.14, h * 0.6, W / 2 + k * 3, h * 0.72); g.fill(); }
  }, -4.75, y + 8.6, 21.5, 0, 0.1, 256);
  for (const z of [-17, 17.5]) inner.prop("wooden_picnic_table", 19.5, y, z, 0.3, 1, [2, 0.8, 2]);
  inner.prop("football", 21.8, y, 12.2, 0, 1); inner.prop("standing_chalkboard_01", 15.4, y, 3.2, 1.2, 1, [0.6, 1.2, 0.8]);
}

function sports(c: Chunk, m: Materials, rnd: () => number) {
  const s = plan("sports"), { b, inner } = c, f = hall(c, m, s, { wall: m.plaster, floor: m.trackBlue, floorTile: 3, inner: m.white, door: 1.6, glass: 3.6 }), y = CURB, H = s.h!, { w, d } = s;
  b.box(m.teal, w + 0.5, 1, d + 0.5, 0, y + H - 0.4, -d / 2); b.box(m.white, w + 0.54, 0.14, d + 0.54, 0, y + H - 0.55, -d / 2);
  for (const k of [-0.32, 0.32]) b.box(m.metal, 2.4, 1.2, 2, k * w, y + H + 0.6, -d * 0.6);
  sign(c.root, s, { en: "RIVERSIDE SPORTS CLUB", color: "#0f766e" }, y + H - 0.85, 11, 0.95, 0.32);
  // Mirror wall and dumbbells
  inner.box(m.mirror, 0.03, 2.3, 15, w / 2 - 0.3, f + 0.5, -11);
  for (let r = 0; r < 2; r++) { inner.box(m.metal, 0.5, 0.06, 7, w / 2 - 0.9, f + 0.42 + r * 0.45, -9); for (let i = 0; i < 12; i++) { const z = -5.9 - i * 0.56, k = 0.07 + i * 0.004; for (const q of [-0.13, 0.13]) inner.add(m.black, new THREE.CylinderGeometry(k, k, 0.1, 10), w / 2 - 0.9 + q, f + 0.45 + r * 0.45 + k, z, 0, 0, Math.PI / 2); inner.add(m.chrome, new THREE.CylinderGeometry(0.02, 0.02, 0.2, 6), w / 2 - 0.9, f + 0.45 + r * 0.45 + k, z, 0, 0, Math.PI / 2); } }
  inner.block(0.7, 1.2, 7.2, w / 2 - 0.9, f, -9);
  // Treadmills along the left wall
  for (let i = 0; i < 5; i++) {
    const z = -4 - i * 2.4, x = -w / 2 + 1.7;
    inner.box(m.black, 1.9, 0.18, 0.8, x, f, z); inner.box(m.metal, 1.6, 0.02, 0.55, x + 0.05, f + 0.18, z);
    for (const k of [-0.36, 0.36]) { inner.add(m.metal, new THREE.BoxGeometry(0.05, 1.15, 0.06), x - 0.75, f + 0.7, z + k, 0, 0, 0.12); inner.box(m.metal, 0.6, 0.05, 0.05, x - 0.5, f + 0.95, z + k); }
    inner.box(m.black, 0.1, 0.34, 0.74, x - 0.85, f + 1.15, z); inner.box(m.screen, 0.012, 0.22, 0.4, x - 0.79, f + 1.22, z);
    inner.block(1.9, 1.2, 0.8, x, f, z);
  }
  // Benches with barbells
  for (const [x, z] of [[2, -9], [2, -13], [2, -17]]) {
    inner.box(m.black, 0.36, 0.1, 1.5, x, f + 0.42, z); for (const k of [-0.6, 0.6]) inner.box(m.metal, 0.3, 0.42, 0.06, x, f, z + k);
    for (const k of [-0.55, 0.55]) inner.box(m.metal, 0.06, 1.15, 0.06, x + k, f, z - 0.6);
    inner.add(m.chrome, new THREE.CylinderGeometry(0.022, 0.022, 2.1, 8), x, f + 1.17, z - 0.6, 0, 0, Math.PI / 2);
    for (const k of [-0.82, -0.74, 0.74, 0.82]) inner.add(k > 0 === (z < -12) ? m.red : m.black, new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), x + k, f + 1.17, z - 0.6, 0, 0, Math.PI / 2);
    inner.block(1.7, 1.2, 1.5, x, f, z - 0.1);
  }
  // Bags, mats, lockers
  for (const x of [-6, -3.4]) { inner.cyl(m.chrome, 0.012, 2, x, f + 3.4, -19); inner.cyl(m.red, 0.19, 1.35, x, f + 0.95, -19, 0.19, 18); inner.cyl(m.black, 0.193, 0.12, x, f + 1.7, -19, 0.193, 18); inner.block(0.4, 2, 0.4, x, f, -19); }
  for (let i = 0; i < 4; i++) inner.box([m.fabricBlue, m.teal, m.fabricGreen, m.goods[5]][i], 0.75, 0.02, 1.85, -5.4 + (i % 2) * 1.5, f, -9.5 - Math.floor(i / 2) * 2.6);
  for (let i = 0; i < 16; i++) inner.box(i % 3 ? m.metal : m.teal, 0.62, 2, 0.5, 3.2 + i * 0.52 - 0.5, f, -d + 0.6); inner.block(9, 2, 0.6, 6.6, f, -d + 0.6);
  inner.box(m.wood, 2.4, 1.02, 0.7, -5.8, f, -3.2, { solid: true, tile: 2 }); inner.box(m.white, 2.5, 0.05, 0.8, -5.8, f + 1.02, -3.2); inner.prop("boombox", -6.3, f + 1.07, -3.2, 0.2, 0.8);
  panel(c.detail, s, 7, 1.5, (g, W, h) => { g.fillStyle = "#0f3d3a"; g.fillRect(0, 0, W, h); text(g, [["ONE MORE REP. ONE MORE WORD.", h * 0.42, 54, "#fff"], ["Warm up · Drink water · Rest on Sundays", h * 0.7, 34, "#a7f3d0", 600]], W / 2); }, -4.6, f + 3.9, -d + 0.3, 0, 0.3);
  const { plant } = kit(inner, m, s, f, rnd); plant(10.6, -1);

  // Basketball court
  const X = -139, Z = -56.5;
  b.at(X, 0, Z); inner.at(X, 0, Z);
  b.add(m.track, metricBox(53, 0.02, 23, 4), 0, y + 0.01, 0); b.add(m.trackBlue, metricBox(28, 0.02, 15, 4), 0, y + 0.02, 0);
  const ln = (w2: number, d2: number, x: number, z: number) => b.add(m.paint, new THREE.PlaneGeometry(w2, d2), x, y + 0.034, z, 0, -Math.PI / 2);
  for (const k of [-1, 1]) { ln(28, 0.07, 0, k * 7.5); ln(0.07, 15, k * 14, 0); ln(5.8, 0.07, k * 11.1, 2.45); ln(5.8, 0.07, k * 11.1, -2.45); ln(0.07, 4.9, k * 8.2, 0); }
  ln(0.07, 15, 0, 0); b.add(m.paint, new THREE.RingGeometry(1.76, 1.83, 40), 0, y + 0.034, 0, 0, -Math.PI / 2);
  for (const k of [-1, 1]) {
    b.add(m.paint, new THREE.RingGeometry(1.76, 1.83, 30, 1, k > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), k * 8.2, y + 0.034, 0, 0, -Math.PI / 2);
    b.add(m.paint, new THREE.RingGeometry(6.7, 6.77, 40, 1, k > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), k * 12.45, y + 0.034, 0, 0, -Math.PI / 2);
    b.cyl(m.metal, 0.12, 3.3, k * 15.2, y, 0, 0.1, 12); b.add(m.metal, new THREE.BoxGeometry(1.9, 0.1, 0.1), k * 14.3, y + 3.35, 0); b.block(0.3, 3, 0.3, k * 15.2, 0, 0);
    b.box(m.white, 0.05, 1.05, 1.8, k * 12.85, y + 2.9, 0); b.box(m.red, 0.06, 0.05, 0.6, k * 12.82, y + 3.1, 0); b.box(m.red, 0.06, 0.05, 0.6, k * 12.82, y + 3.55, 0);
    b.add(m.orange, new THREE.TorusGeometry(0.23, 0.018, 8, 28), k * 12.5, y + 3.05, 0, 0, Math.PI / 2); b.add(m.netting, new THREE.CylinderGeometry(0.22, 0.14, 0.42, 12, 3, true), k * 12.5, y + 2.84, 0);
  }
  b.add(m.orange, new THREE.SphereGeometry(0.12, 18, 12), 3.2, y + 0.15, -2.1);
  // Bleachers, fence posts, benches
  for (let r = 0; r < 4; r++) { b.box(m.metal, 0.8, 0.45 + r * 0.42, 17, -21.5 - r * 0.8, y, 0); b.box(r % 2 ? m.teal : m.white, 0.7, 0.06, 17, -21.5 - r * 0.8, y + 0.45 + r * 0.42, 0); }
  b.block(3.2, 1.8, 17, -22.7, 0, 0);
  for (const x of [17.5, -17.5]) inner.prop("football", x, y + 0.02, 5, 0, 1);
  for (const [x, z] of [[21, 9.4], [-14, 9.4]]) { inner.box(m.wood, 2, 0.07, 0.42, x, y + 0.42, z); for (const k of [-0.8, 0.8]) inner.box(m.metal, 0.07, 0.42, 0.4, x + k, y, z); inner.block(2, 0.5, 0.45, x, y, z); }
}

function fire(c: Chunk, m: Materials, rnd: () => number) {
  const s = plan("fire"), { b, inner } = c, f = hall(c, m, s, { wall: m.brick, floor: m.concrete, floorTile: 4, inner: m.white, open: true }), y = CURB, H = s.h!, { w, d } = s;
  // Three open bays with red doors rolled up
  for (const [x, pw] of [[-12.55, 0.9], [-4.1, 0.9], [4.1, 0.9], [12.55, 0.9]]) b.box(m.brick, pw, H, 0.7, x, y, -0.35, { solid: true, tile: 2.5 });
  for (const x of [-8.3, 0, 8.3]) { b.box(m.red, 7.5, 0.9, 0.16, x, y + H - 1.3, -0.4); for (let i = 0; i < 3; i++) b.box(m.metal, 7.5, 0.03, 0.18, x, y + H - 1.2 + i * 0.28, -0.4); b.add(m.paintYellow, new THREE.PlaneGeometry(0.14, 6), x - 3, y + 0.03, 2.8, 0, -Math.PI / 2); b.add(m.paintYellow, new THREE.PlaneGeometry(0.14, 6), x + 3, y + 0.03, 2.8, 0, -Math.PI / 2); }
  b.box(m.brick, w, 0.5, 0.8, 0, y + H - 0.4, -0.35, { tile: 2.5 });
  tower(b, m, 0, -d / 2, w, d, s.floors, s.style, y + H + 0.3);
  b.box(m.brick, 4.4, 14, 4.4, 10.6, y + H, -d + 2.4, { tile: 2.5 }); gable(b, m, 10.6, y + H + 14, -d + 2.4, 4.4, 4.4, 2.2, m.brick);
  sign(c.root, s, { en: "FIRE STATION 12", color: "#a3170f" }, y + H + 0.35, 10, 1, 0.14);
  // Coats and helmets on hooks, hoses, table
  for (let i = 0; i < 7; i++) {
    const z = -5 - i * 1.25;
    inner.box(m.red, 0.5, 2.3, 0.06, w / 2 - 0.55, f, z - 0.6); inner.box(m.fabricTan, 0.26, 1, 0.62, w / 2 - 0.5, f + 0.65, z); inner.box(m.paintYellow, 0.27, 0.07, 0.63, w / 2 - 0.5, f + 0.95, z); inner.box(m.paintYellow, 0.27, 0.07, 0.63, w / 2 - 0.5, f + 1.25, z);
    inner.add(i % 3 ? m.black : m.red, new THREE.SphereGeometry(0.17, 14, 8, 0, 7, 0, 1.7), w / 2 - 0.5, f + 1.92, z); inner.box(m.wood, 0.5, 0.05, 1.2, w / 2 - 0.5, f + 1.85, z);
  }
  inner.block(0.6, 2.3, 9, w / 2 - 0.5, f, -8.8);
  for (let i = 0; i < 4; i++) { const x = 5.6 + i * 1.5; inner.add(m.red, new THREE.CylinderGeometry(0.42, 0.42, 0.2, 28), x, f + 1.4, -d + 0.45, 0, Math.PI / 2); inner.add(m.cream, new THREE.TorusGeometry(0.3, 0.08, 8, 28), x, f + 1.4, -d + 0.58); inner.add(m.cream, new THREE.TorusGeometry(0.15, 0.07, 8, 24), x, f + 1.4, -d + 0.58); }
  const { table, chair, cup } = kit(inner, m, s, f, rnd); table(8, -12, 0.7); chair(7, -12, Math.PI / 2, m.red); chair(9, -12, -Math.PI / 2, m.red); cup(8.2, f + 0.77, -11.9);
  b.cyl(m.chrome, 0.05, H, 2.4, f, -13, 0.05, 14); inner.add(m.black, new THREE.TorusGeometry(0.7, 0.12, 8, 24), 2.4, f + 0.06, -13, 0, Math.PI / 2); b.block(0.2, 3, 0.2, 2.4, f, -13);
  inner.prop("tool_cart", -1.2, f, -15.6, 0.1, 1, [1.2, 1, 0.8]); inner.prop("portable_generator", 1, f, -15.8, 0.4, 1, [0.8, 0.6, 0.6]);
  panel(c.detail, s, 4.6, 1.9, (g, W, h) => { g.fillStyle = "#a3170f"; g.fillRect(0, 0, W, h); text(g, [["IN AN EMERGENCY, CALL 911", h * 0.22, 60, "#fff"], ["1. What is happening?", h * 0.46, 48, "#ffe9c7", 600], ["2. Where are you?", h * 0.63, 48, "#ffe9c7", 600], ["3. Is anyone hurt?", h * 0.8, 48, "#ffe9c7", 600]], W / 2); }, 0, f + 2.7, -d + 0.34, 0, 0.35);
}

// ─── Airport district ────────────────────────────────────────────────────

function airport(c: Chunk, m: Materials) {
  const s = plan("airport"), { b, inner } = c, f = hall(c, m, s, { wall: m.white, floor: m.granite, floorTile: 4, inner: m.white, door: 2.6, glass: 7.6, backGlass: true }), y = CURB, H = s.h!, { w } = s;
  // Long curved roof reaching over the drop-off lane
  const roof = new THREE.Shape();
  roof.moveTo(5.5, 0.5); roof.lineTo(5.5, 0.9); roof.bezierCurveTo(-4, 5.2, -22, 5.4, -35, 0.7); roof.lineTo(-35, 0.3); roof.lineTo(-32, 0); roof.lineTo(0.4, 0); roof.closePath();
  b.add(m.plane, new THREE.ExtrudeGeometry(roof, { depth: w + 3, bevelEnabled: false, curveSegments: 28 }).translate(0, 0, -(w + 3) / 2).rotateY(-Math.PI / 2), 0, y + H + 0.1, 0);
  for (const x of [-20, -12, 12, 20]) { b.cyl(m.white, 0.22, H + 0.6, x, y, 4.4, 0.16, 16); b.block(0.5, 3, 0.5, x, 0, 4.4); }
  sign(c.root, s, { en: "SKYLINE AIRPORT", color: "#1d4ed8" }, y + H - 0.35, 15, 1.3, 0.4);
  // Check-in
  for (const x of [-18.6, -13.8, -9]) {
    inner.box(m.navy, 3, 1, 0.7, x, f, -12.1, { solid: true }); inner.box(m.white, 3.1, 0.06, 0.82, x, f + 1, -12.1); inner.box(m.metal, 1.1, 0.3, 1.5, x + 2.3, f, -12.4, { solid: true }); inner.box(m.black, 0.9, 0.03, 1.4, x + 2.3, f + 0.3, -12.4);
    inner.box(m.black, 0.5, 0.32, 0.03, x - 0.8, f + 1.15, -12.2); inner.box(m.screen, 0.46, 0.28, 0.01, x - 0.8, f + 1.17, -12.225);
    panel(c.detail, s, 2.8, 0.62, (g, W, h) => { g.fillStyle = "#0b2a5b"; g.fillRect(0, 0, W, h); text(g, [[x === -9 ? "CHECK-IN 3 · HANOI" : x < -15 ? "CHECK-IN 1 · CLOSED" : "CHECK-IN 2 · BAG DROP", h / 2, 76, "#ffd45e"]], W / 2); }, x, f + 3.1, -14.7, 0, 0.8);
  }
  inner.box(m.white, 20.6, 3.8, 0.16, -12.6, f, -15, { solid: true }); inner.box(m.teal, 20.6, 0.12, 0.18, -12.6, f + 2.3, -15);
  // Queue lane posts, luggage
  for (const x of [-16, -11.4, -6.6]) for (const z of [-7.4, -9.8]) { inner.cyl(m.chrome, 0.035, 0.95, x, f, z); inner.cyl(m.chrome, 0.17, 0.03, x, f, z); inner.block(0.2, 1, 0.2, x, f, z); if (z > -9) inner.box(m.navy, 0.04, 0.06, 2.4, x, f + 0.86, z - 1.2); }
  for (const [x, z, r] of [[-17.4, -8.6, 0.3], [-13.2, -9.4, 1.8], [14, -20, 0.9], [-6, -21.4, 2.2]]) inner.prop("vintage_suitcase", x, f, z, r, 1, [0.9, 0.6, 0.5]);
  // Security
  for (const [x0, x1] of [[-2.2, 3], [9.3, w / 2 - 0.3]]) { inner.box(m.glass, x1 - x0, 2.3, 0.05, (x0 + x1) / 2, f + 0.2, -12); inner.box(m.metal, x1 - x0, 0.2, 0.12, (x0 + x1) / 2, f, -12); inner.box(m.metal, x1 - x0, 0.07, 0.12, (x0 + x1) / 2, f + 2.5, -12); inner.block(x1 - x0, 2.6, 0.2, (x0 + x1) / 2, f, -12); }
  inner.box(m.metal, 0.12, 2.6, 3, -2.3, f, -13.5, { solid: true });
  inner.box(m.metal, 1.5, 0.75, 6, 4.2, f, -12, { solid: true }); inner.box(m.black, 1, 0.03, 6, 4.2, f + 0.75, -12); inner.box(m.navy, 1.7, 1, 1.9, 4.2, f + 0.78, -12, { solid: true });
  for (const z of [-9.8, -14.2]) for (let i = 0; i < 2; i++) { inner.box(m.metal, 0.5, 0.1, 0.62, 4.2, f + 0.8, z + i * 0.7); inner.box(m.goods[(i + 3) % 7], 0.3, 0.12, 0.36, 4.2, f + 0.86, z + i * 0.7); }
  for (const k of [-0.62, 0.62]) inner.box(m.white, 0.2, 2.2, 0.75, 7.2 + k, f, -12, { solid: true }); inner.box(m.white, 1.44, 0.25, 0.75, 7.2, f + 2.2, -12); inner.box(m.leafGlow, 0.3, 0.05, 0.02, 7.2, f + 2.3, -11.62);
  // Departure board over the gate
  panel(c.root, s, 11, 3, (g, W, h) => {
    g.fillStyle = "#070d18"; g.fillRect(0, 0, W, h); g.fillStyle = "#12305f"; g.fillRect(0, 0, W, h * 0.19);
    text(g, [["DEPARTURES", h * 0.1, 52, "#ffd45e"]], W * 0.03, "left");
    ([["11:55", "HANOI", "Gate 4", "DELAYED", "#ff8a65"], ["12:20", "SYDNEY", "Gate 2", "BOARDING", "#7ee787"], ["12:45", "LONDON", "Gate 7", "ON TIME", "#cfe3ff"], ["13:10", "TOKYO", "Gate 1", "ON TIME", "#cfe3ff"], ["13:30", "NEW YORK", "Gate 5", "CHECK-IN", "#ffd45e"]] as const).forEach(([time, to, gate, state, color], i) => {
      const yy = h * (0.29 + i * 0.15);
      for (const [t, x, col] of [[time, 0.03, "#fff"], [to, 0.18, "#fff"], [gate, 0.5, "#cfe3ff"], [state, 0.72, color]] as const) text(g, [[t, yy, 50, col, 700]], W * x, "left");
    });
  }, 6.4, f + 5, -11.8, 0, 0.9, 1536);
  inner.box(m.metal, 11.3, 3.3, 0.12, 6.4, f + 3.35, -11.9); for (const k of [-4.5, 4.5]) inner.cyl(m.metal, 0.04, 2, 6.4 + k, f + 6.5, -11.9);
  // Lounge: rows of seats looking out at the apron
  for (const z of [-19, -22.4, -25.8]) for (const x of [-17, -11, 11, 17]) {
    inner.box(m.metal, 4.4, 0.06, 0.1, x, f + 0.36, z);
    for (let i = 0; i < 6; i++) { const px = x - 1.85 + i * 0.74; inner.box(m.navy, 0.64, 0.09, 0.56, px, f + 0.4, z); inner.add(m.navy, new THREE.BoxGeometry(0.64, 0.6, 0.08), px, f + 0.78, z + 0.3, 0, 0.16); }
    for (const k of [-1.9, 1.9]) inner.box(m.metal, 0.08, 0.38, 0.6, x + k, f, z); inner.block(4.5, 0.9, 0.7, x, f, z + 0.1);
  }
  for (const x of [-15, 15]) for (const z of [-6, -17]) { b.cyl(m.white, 0.42, H, x, y, z, 0.42, 28); b.block(0.8, H, 0.8, x, y, z); }
  inner.prop("coffeecart_01", -19.5, f, -17.4, 0.3, 1, [1.8, 1.4, 1.1]); for (const [x, z] of [[-21.6, -2], [21.6, -2], [21.6, -17], [-4, -29], [9, -29]]) inner.prop("potted_plant_01", x, f, z, x, 1.5, [0.7, 1, 0.7]);
  for (const [x, z] of [[2.2, -20], [-1.5, -5.4]]) inner.prop("metal_trash_can", x, f, z, 1, 0.85, [0.5, 0.8, 0.5]);
  for (const [x, t] of [[-12, "GATES 1 – 3"], [3, "GATE 4 · HANOI"], [16, "GATES 5 – 8"]] as const) { panel(c.detail, s, 3.6, 0.7, (g, W, h) => { g.fillStyle = "#ffd45e"; g.fillRect(0, 0, W, h); text(g, [[t, h / 2, 108, "#111827"]], W / 2); }, x, f + 4.1, -28.4, 0, 0.6); inner.box(m.metal, 3.7, 0.8, 0.06, x, f + 3.7, -28.46); for (const k of [-1.5, 1.5]) inner.cyl(m.metal, 0.03, 4, x + k, f + 4.5, -28.46); }
}

function cinema(c: Chunk, m: Materials, rnd: () => number) {
  const s = plan("cinema"), { b, inner } = c, f = hall(c, m, s, { wall: m.black, floor: m.velvet, floorTile: 2, inner: m.velvet, door: 1.8, glass: 3 }), y = CURB, H = s.h!, { w, d } = s;
  b.box(m.plum, w + 0.2, 6.5, d + 0.2, 0, y + H + 0.3, -d / 2); b.box(m.gold, w + 0.5, 0.2, d + 0.5, 0, y + H + 6.8, -d / 2);
  for (let i = 0; i < 9; i++) b.box(m.gold, 0.12, 6.4, 0.16, -w / 2 + 1 + i * 3, y + H + 0.35, 0.14);
  // Marquee
  b.box(m.black, 17, 1.35, 3.4, 0, y + 3.3, 1.7); b.block(17, 1.4, 3.4, 0, y + 3.3, 1.7);
  const films: Draw = (g, W, h) => { g.fillStyle = "#fff6df"; g.fillRect(0, 0, W, h); text(g, [["THE LAST TRAIN   7:00", h * 0.32, h * 0.32, "#1a1020"], ["OCEAN BLUE   7:30", h * 0.7, h * 0.32, "#b3122f"]], W / 2); };
  panel(c.root, s, 16.4, 1.15, films, 0, y + 3.98, 3.42, 0, 0.75, 2048);
  for (let i = 0; i <= 40; i++) for (const yy of [y + 3.33, y + 4.62]) b.add(m.bulbs, new THREE.SphereGeometry(0.06, 8, 6), -8.4 + i * 0.42, yy, 3.44);
  for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) b.add(m.bulbs, new THREE.CylinderGeometry(0.1, 0.1, 0.05, 12), -7 + i * 2.8, y + 3.28, 0.6 + k);
  // Blade sign
  b.box(m.plum, 0.5, 8.6, 1.9, -9.6, y + 4.8, 1.2); b.block(0.5, 8, 1.9, -9.6, y + 4.8, 1.2);
  for (const k of [-1, 1]) panel(c.root, s, 1.7, 8.2, (g, W, h) => { g.fillStyle = "#3b0a45"; g.fillRect(0, 0, W, h); [..."STARLIGHT"].forEach((ch, i) => text(g, [[ch, h * (0.08 + i * 0.105), W * 0.62, i % 2 ? "#ffd45e" : "#ff8fd8", 900]], W / 2)); }, -9.6 + k * 0.27, y + 9.1, 1.2, (k * Math.PI) / 2, 1, 256);
  sign(c.root, s, { en: "★ STARLIGHT CINEMA ★", color: "#86198f" }, y + H + 3.4, 15, 1.7, 0.3);

  const { counter, plant, cz } = kit(inner, m, s, f, rnd);
  counter(8, m.gold); menuBoard(c.detail, s, f + 0.5);
  // Popcorn machine
  inner.box(m.red, 1.1, 0.3, 0.55, -2.6, f + 1.06, cz); inner.box(m.glass, 1, 0.85, 0.5, -2.6, f + 1.36, cz); inner.box(m.red, 1.12, 0.22, 0.58, -2.6, f + 2.2, cz); for (const k of [-0.5, 0.5]) for (const q of [-0.24, 0.24]) inner.box(m.gold, 0.04, 0.85, 0.04, -2.6 + k, f + 1.36, cz + q);
  for (let i = 0; i < 90; i++) inner.add(i % 4 ? m.cream : m.paintYellow, new THREE.IcosahedronGeometry(0.035, 0), -3.02 + rnd() * 0.84, f + 1.4 + rnd() * 0.32, cz - 0.18 + rnd() * 0.36, rnd() * 3);
  for (let i = 0; i < 4; i++) { inner.cyl(m.red, 0.07, 0.2, 1.4 + i * 0.3, f + 1.06, cz, 0.095, 12); inner.cyl(m.cream, 0.08, 0.05, 1.4 + i * 0.3, f + 1.25, cz, 0.06, 10); }
  // Posters
  const posters: [string, string, string, string, string][] = [["THE LAST TRAIN", "Nobody remembers getting on.", "#101827", "#f97316", "train"], ["OCEAN BLUE", "A little fish with a big dream.", "#0369a1", "#a5f3fc", "fish"], ["PAPER MOON CAFÉ", "Love, one cup at a time.", "#7c2d12", "#fde68a", "moon"], ["CITY OF KITES", "Let go and fly.", "#4c1d95", "#fda4af", "kite"]];
  posters.forEach(([title, line, bg, fg, art], i) => {
    const k = i < 2 ? -1 : 1, z = -4.4 - (i % 2) * 4.6;
    inner.box(m.gold, 0.06, 3, 2.1, k * (w / 2 - 0.3), f + 0.75, z);
    panel(c.detail, s, 1.9, 2.8, (g, W, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h); grad.addColorStop(0, bg); grad.addColorStop(1, "#050510"); g.fillStyle = grad; g.fillRect(0, 0, W, h);
      g.fillStyle = fg; g.globalAlpha = 0.95; const cx = W / 2, cy = h * 0.42;
      if (art === "train") { g.beginPath(); g.moveTo(cx - 40, cy - 120); g.lineTo(cx + 40, cy - 120); g.lineTo(cx + 190, cy + 210); g.lineTo(cx - 190, cy + 210); g.fill(); g.fillStyle = "#0b1020"; g.fillRect(cx - 70, cy - 30, 140, 130); g.fillStyle = "#fff3c4"; for (const q of [-38, 38]) { g.beginPath(); g.arc(cx + q, cy + 62, 17, 0, 7); g.fill(); } }
      else if (art === "fish") { g.beginPath(); g.ellipse(cx, cy, 130, 72, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(cx + 105, cy); g.lineTo(cx + 205, cy - 82); g.lineTo(cx + 205, cy + 82); g.fill(); g.fillStyle = "#0b1020"; g.beginPath(); g.arc(cx - 72, cy - 14, 13, 0, 7); g.fill(); }
      else if (art === "moon") { g.beginPath(); g.arc(cx, cy - 40, 105, 0, 7); g.fill(); g.fillStyle = "#fff"; g.fillRect(cx - 62, cy + 100, 124, 84); g.beginPath(); g.arc(cx + 70, cy + 140, 28, 0, 7); g.lineWidth = 13; g.strokeStyle = "#fff"; g.stroke(); }
      else for (const [kx, ky, r] of [[-90, -60, 70], [70, -110, 54], [40, 60, 88]]) { g.beginPath(); g.moveTo(cx + kx, cy + ky - r); g.lineTo(cx + kx + r * 0.7, cy + ky); g.lineTo(cx + kx, cy + ky + r); g.lineTo(cx + kx - r * 0.7, cy + ky); g.fill(); }
      g.globalAlpha = 1; text(g, [[title, h * 0.76, title.length > 13 ? 54 : 62, "#fff", 900], [line, h * 0.85, 27, fg, 500]], W / 2);
    }, k * (w / 2 - 0.36), f + 2.25, z, (-k * Math.PI) / 2, 0.55, 512);
  });
  for (const k of [-1, 1]) { inner.prop("sofa_03", k * 6.8, f, -2.6, k * 0.25 + Math.PI, 0.9, [2.4, 1, 1]); inner.box(m.black, 2.2, 2.5, 0.12, k * 9.6, f, -d + 0.36); inner.box(m.gold, 2.4, 0.12, 0.16, k * 9.6, f + 2.5, -d + 0.36); panel(c.detail, s, 1.8, 0.45, (g, W, h) => { g.fillStyle = "#ffd45e"; g.fillRect(0, 0, W, h); text(g, [[k < 0 ? "SCREEN 1" : "SCREEN 2", h / 2, 150, "#3b0a45"]], W / 2); }, k * 9.6, f + 2.95, -d + 0.4, 0, 0.8, 768); }
  for (const x of [-1.9, 1.9]) for (const z of [-4, -6.5, -9]) { inner.cyl(m.gold, 0.035, 0.95, x, f, z); inner.cyl(m.gold, 0.17, 0.03, x, f, z); inner.block(0.2, 1, 0.2, x, f, z); if (z > -9) inner.box(m.red, 0.04, 0.06, 2.5, x, f + 0.82, z - 1.25); }
  plant(-11.6, -1.2); plant(11.6, -1.2);
}

function site(c: Chunk, m: Materials, rnd: () => number) {
  const { b, inner } = c, y = CURB;
  b.at(140, 0, -70); inner.at(140, 0, -70);
  b.add(m.concrete, metricBox(54, 0.02, 55, 5), 1.5, y + 0.012, 0); b.add(m.soil, new THREE.CylinderGeometry(7, 8.5, 0.05, 20), -9, y + 0.02, 14);
  // Concrete skeleton, one floor less on every step
  const ox = 14, W = 24, D = 44, F = 3.6;
  for (let fl = 0; fl <= 5; fl++) {
    const len = D - Math.max(0, fl - 2) * 9, z0 = -D / 2;
    if (fl) b.box(m.concrete, W, 0.35, len, ox, y + fl * F - 0.35, z0 + len / 2, { tile: 4 });
    if (fl < 5) for (let ix = 0; ix <= 3; ix++) for (let z = z0 + 0.6; z <= z0 + (D - Math.max(0, fl - 1) * 9); z += 6.9) { b.box(m.concrete, 0.55, F - 0.35, 0.55, ox - W / 2 + 0.6 + ix * ((W - 1.2) / 3), y + fl * F, z, { tile: 3 }); if (!fl) b.block(0.55, 3, 0.55, ox - W / 2 + 0.6 + ix * ((W - 1.2) / 3), y, z); }
    if (fl === 3 || fl === 5) for (let i = 0; i < 14; i++) b.cyl(m.rust, 0.02, 1.1, ox - W / 2 + 1 + rnd() * (W - 2), y + fl * F, z0 + len - rnd() * 6, 0.02, 5);
  }
  b.block(W, 30, D, ox, y + F - 0.35, 0);
  // Scaffold on the street side
  for (let z = -21; z <= 21; z += 3.5) for (let fl = 0; fl < 4; fl++) { b.cyl(m.metal, 0.035, F, ox - W / 2 - 1.4, y + fl * F, z, 0.035, 6); b.box(m.metal, 1.4, 0.05, 0.05, ox - W / 2 - 0.7, y + fl * F + F - 0.4, z); if (z < 21) { b.box(m.planks, 1.2, 0.06, 3.5, ox - W / 2 - 0.75, y + fl * F + F - 0.38, z + 1.75, { tile: 2 }); b.box(m.paintYellow, 0.05, 0.05, 3.5, ox - W / 2 - 1.4, y + fl * F + F + 0.55, z + 1.75); } }
  b.block(1.5, 3, 42.5, ox - W / 2 - 0.75, y, 0);
  // Tower crane
  const tx = -10, tz = -20, th = 33;
  b.box(m.concrete, 4, 0.8, 4, tx, y, tz, { solid: true, tile: 3 });
  const beam = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r = 0.06) => {
    const from = new THREE.Vector3(x0, y0, z0), dir = new THREE.Vector3(x1, y1, z1).sub(from), g = new THREE.CylinderGeometry(r, r, dir.length(), 5);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize())).translate(x0 + dir.x / 2, y0 + dir.y / 2, z0 + dir.z / 2);
    b.add(m.yellow, g);
  };
  for (const a of [-0.7, 0.7]) for (const q of [-0.7, 0.7]) beam(tx + a, y + 0.8, tz + q, tx + a, th, tz + q, 0.09);
  for (let h = 0.8; h < th - 1.8; h += 1.8) { beam(tx - 0.7, h, tz - 0.7, tx + 0.7, h + 1.8, tz - 0.7, 0.04); beam(tx - 0.7, h, tz + 0.7, tx + 0.7, h + 1.8, tz + 0.7, 0.04); beam(tx - 0.7, h, tz - 0.7, tx - 0.7, h + 1.8, tz + 0.7, 0.04); beam(tx + 0.7, h, tz - 0.7, tx + 0.7, h + 1.8, tz + 0.7, 0.04); }
  beam(tx, th + 5, tz, tx + 26, th + 0.9, tz, 0.05); beam(tx, th + 5, tz, tx - 9, th + 0.6, tz, 0.05); beam(tx, th, tz, tx, th + 5, tz, 0.12);
  for (const q of [-0.5, 0.5]) beam(tx - 10, th, tz + q, tx + 31, th, tz + q, 0.08); beam(tx, th + 1.1, tz, tx + 30, th + 1.1, tz, 0.08);
  for (let i = 0; i < 20; i++) { beam(tx + i * 1.5, th, tz - 0.5, tx + i * 1.5 + 0.75, th + 1.1, tz, 0.035); beam(tx + i * 1.5 + 0.75, th + 1.1, tz, tx + i * 1.5 + 1.5, th, tz + 0.5, 0.035); }
  b.box(m.concrete, 2.6, 2, 1.5, tx - 8.6, th - 1.6, tz); b.box(m.white, 1.4, 1.7, 1.3, tx + 1.3, th - 1.8, tz + 1); b.box(m.screenDark, 0.05, 0.9, 1.1, tx + 2.02, th - 1.2, tz + 1);
  beam(tx + 20, th, tz, tx + 20, 15, tz, 0.02); b.box(m.metal, 0.4, 0.6, 0.4, tx + 20, 14.6, tz); b.box(m.concrete, 3, 1.2, 1, tx + 20, 13.2, tz, { tile: 3 });
  // Street side: barriers with one gap where Mike stands
  for (let z = -26; z <= 26; z += 1.75) if (Math.abs(z - 6) > 2.4) { inner.prop("concrete_road_barrier", -25, y, z, Math.PI / 2, 1.1); inner.block(0.7, 1.6, 1.75, -25, y, z); }
  b.box(m.red, 0.07, 0.12, 4.4, -25, y + 0.95, 6); for (let i = 0; i < 5; i++) b.box(m.white, 0.08, 0.125, 0.45, -25, y + 0.948, 4.2 + i * 0.9); b.block(0.3, 1.6, 4.4, -25, y, 6);
  for (const [x, z] of [[-26.6, 3.2], [-26.6, 8.8], [-21, 2], [-20.6, 10.4], [-17, 6]]) { b.cyl(m.orange, 0.17, 0.62, x, y + 0.03, z, 0.03, 16); b.cyl(m.white, 0.115, 0.12, x, y + 0.28, z, 0.09, 16); b.box(m.orange, 0.42, 0.04, 0.42, x, y, z); b.block(0.3, 0.6, 0.3, x, y, z); }
  inner.prop("portable_generator", -18, y, 14.5, 0.6, 1.2, [1, 0.7, 0.8]); inner.prop("tool_cart", -16.4, y, 1.5, 1.2, 1, [1.2, 1, 0.8]); inner.prop("hand_truck", -14.6, y, 5, 2.4, 1, [0.5, 1.2, 0.5]);
  for (let i = 0; i < 12; i++) inner.prop("cement_bag", -14 + (i % 3) * 0.55, y + Math.floor(i / 6) * 0.17, 17 + Math.floor((i % 6) / 3) * 0.75, (i % 2) * 0.12, 1); inner.block(1.9, 0.5, 1.6, -13.5, y, 17.4);
  for (let i = 0; i < 6; i++) b.add(m.concrete, new THREE.CylinderGeometry(0.42, 0.42, 5, 18, 1, true), -11 + (i % 3) * 0.9 + (i > 2 ? 0.45 : 0), y + 0.44 + (i > 2 ? 0.76 : 0), 23, 0, Math.PI / 2); b.block(3, 1.4, 5, -10, y, 23);
  // Site office
  b.box(m.fabricBlue, 2.6, 2.7, 6.4, -19.5, y, -12, { solid: true }); b.box(m.screenDark, 0.05, 1, 1.6, -20.82, y + 1.1, -10.6); b.box(m.white, 0.06, 2.05, 0.95, -20.82, y, -13.4);
  const board = { x: 140, z: -70, rot: -Math.PI / 2 };
  panel(c.root, board, 3.4, 1.7, (g, W, h) => { g.fillStyle = "#f7b500"; g.fillRect(0, 0, W, h); g.strokeStyle = "#111"; g.lineWidth = 22; g.strokeRect(24, 24, W - 48, h - 48); text(g, [["ROAD CLOSED", h * 0.32, 130, "#111", 900], ["Airport: follow the yellow signs →", h * 0.62, 50, "#111", 700], ["Open again on Friday", h * 0.79, 44, "#111", 500]], W / 2); }, 11, y + 1.9, 25.6, 0, 0.12);
  for (const k of [-1.5, 1.5]) b.box(m.metal, 0.08, 2.7, 0.08, -25.5, y, 11 + k);
  panel(c.root, board, 5, 2.6, (g, W, h) => { g.fillStyle = "#f8fafc"; g.fillRect(0, 0, W, h); g.fillStyle = "#0e7490"; g.fillRect(0, 0, W, h * 0.24); text(g, [["CITY HOSPITAL", h * 0.12, 84, "#fff"], ["Opening next spring", h * 0.4, 62, "#0f172a"], ["DANGER: hard hats must be worn", h * 0.62, 50, "#b91c1c"], ["Visitors, please report to the site office", h * 0.8, 40, "#334155", 500]], W / 2); }, -9, y + 3.2, 25.6, 0, 0.12);
  for (const k of [-2.2, 2.2]) b.box(m.metal, 0.1, 4.4, 0.1, -25.5, y, -9 + k);
}

/** Apron, runway, control tower and hills to the east. Seen, not walked on. */
function airfield(c: Chunk, m: Materials, rnd: () => number) {
  const { b } = c, X = WORLD.east + 1.5;
  b.at(0, 0, 0);
  b.add(m.field, metricBox(520, 0.02, 780, 14), X + 260, -0.03, PROMENADE - 390);
  b.add(m.concrete, metricBox(66, 0.02, 190, 7), X + 33, 0, -25);
  b.add(m.asphalt, metricBox(34, 0.02, 700, 6), X + 122, 0, PROMENADE - 360); b.add(m.asphalt, metricBox(76, 0.02, 16, 6), X + 84, 0.004, -96); b.add(m.asphalt, metricBox(76, 0.02, 16, 6), X + 84, 0.004, 52);
  const ln = (w: number, d: number, x: number, z: number, mat: THREE.Material = m.paint) => b.add(mat, new THREE.PlaneGeometry(w, d), x, 0.02, z, 0, -Math.PI / 2);
  for (let z = 84; z > -560; z -= 28) ln(0.9, 16, X + 122, z);
  for (const z of [100, -590]) for (let i = 0; i < 8; i++) ln(1.7, 14, X + 108.5 + i * 3.9, z);
  for (const k of [-16, 16]) ln(0.5, 690, X + 122 + k, PROMENADE - 360);
  for (const z of [0, -62]) { ln(24, 0.3, X + 25, z, m.paintYellow); ln(0.3, 40, X + 48, z, m.paintYellow); } ln(0.3, 178, X + 48, -25, m.paintYellow);
  // Fence
  for (let z = -168; z <= 108; z += 6) if (Math.abs(z) > 24) { b.cyl(m.metal, 0.05, 2.6, X - 0.6, 0, z, 0.05, 6); b.box(m.metal, 0.03, 0.04, 6, X - 0.6, 2.55, z + 3); b.box(m.netting, 0.02, 2.4, 6, X - 0.6, 0.1, z + 3); }
  // Jet bridge from the lounge to the plane at gate 4
  b.box(m.plane, 13, 2.6, 2.6, 159, 3.4, -5); b.box(m.screenDark, 11, 1, 2.7, 159, 4.3, -5); b.cyl(m.metal, 0.3, 3.4, 163, 0, -5); b.cyl(m.plane, 1.9, 3, 165.8, 3.2, -5, 1.9, 24); b.box(m.metal, 3.4, 0.5, 1, 163, 0, -5);
  // Control tower
  const cx = X + 44, cz = -78;
  b.cyl(m.white, 2.6, 24, cx, 0, cz, 1.9, 24); b.cyl(m.metal, 2.4, 1.2, cx, 24, cz, 4.4, 24); b.cyl(m.screenDark, 4.4, 2.6, cx, 25.2, cz, 5, 24); b.cyl(m.white, 5.4, 0.5, cx, 27.8, cz, 5.2, 24); b.cyl(m.red, 0.1, 5, cx, 28.3, cz, 0.05, 8);
  for (const z of [-96, -126]) { // hangars
    const s = new THREE.Shape(); s.moveTo(-13, 0); s.lineTo(-13, 4); s.absarc(0, 4, 13, Math.PI, 0, true); s.lineTo(13, 0); s.closePath();
    b.add(m.plane, new THREE.ExtrudeGeometry(s, { depth: 30, bevelEnabled: false, curveSegments: 20 }).scale(1, 0.62, 1), X + 18, 0, z, Math.PI / 2); b.box(m.screenDark, 0.2, 7.4, 20, X + 17.9, 0, z);
  }
  // Hills
  const hill = (x: number, z: number, r: number, h: number) => {
    const g = new THREE.PlaneGeometry(r * 2, r * 2, 22, 22).rotateX(-Math.PI / 2), p = g.attributes.position as THREE.BufferAttribute, a = rnd() * 9;
    for (let i = 0; i < p.count; i++) { const px = p.getX(i) / r, pz = p.getZ(i) / r, q = Math.max(0, 1 - Math.hypot(px, pz)); p.setY(i, h * q * q * (3 - 2 * q) * (0.8 + 0.2 * Math.sin(px * 7 + a) * Math.cos(pz * 6 - a)) - 0.5); }
    const uv = g.attributes.uv as THREE.BufferAttribute; for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * r) / 9, (uv.getY(i) * r) / 9);
    g.computeVertexNormals(); b.add(m.hill, g, x, 0, z);
  };
  for (let i = 0; i < 11; i++) hill(X + 250 + rnd() * 110, 60 - i * 70, 70 + rnd() * 50, 22 + rnd() * 34);
}

function shelter(c: Chunk, m: Materials, s: (typeof BUS_STOPS)[number]) {
  const { b } = c, y = CURB;
  b.at(s.x, 0, s.z, s.rot);
  for (const x of [-1.8, 1.8]) for (const z of [-0.75, 0.55]) b.box(m.metal, 0.08, 2.5, 0.08, x, y, z);
  b.box(m.metal, 4, 0.1, 1.7, 0, y + 2.5, -0.1); b.box(m.glass, 3.6, 1.9, 0.04, 0, y + 0.35, -0.75); b.box(m.glass, 0.04, 1.9, 1.2, -1.8, y + 0.35, -0.1);
  b.box(m.wood, 2.2, 0.06, 0.4, -0.5, y + 0.45, -0.45); for (const k of [-1.4, 0.4]) b.box(m.metal, 0.06, 0.45, 0.35, k, y, -0.45);
  b.block(3.8, 2.4, 0.12, 0, y, -0.75); b.block(0.12, 2.4, 1.3, -1.8, y, -0.1); b.block(2.2, 0.6, 0.45, -0.5, y, -0.45);
  b.cyl(m.metal, 0.05, 3, 2.7, y, 0.5, 0.05, 8); b.block(0.2, 3, 0.2, 2.7, y, 0.5);
  const info = place(s.place);
  for (const k of [0, Math.PI]) panel(c.root, s, 0.9, 0.9, (g, W, h) => { g.fillStyle = "#0e7490"; g.beginPath(); g.roundRect(0, 0, W, h, 60); g.fill(); text(g, [["BUS", h * 0.36, 170, "#fff", 900], [info.en.toUpperCase(), h * 0.72, 52, "#ffe08a", 700]], W / 2); }, 2.7, y + 2.75, 0.5 + (k ? -0.03 : 0.03), k, 0.5, 512);
  panel(c.root, s, 1.1, 1.6, (g, W, h) => { g.fillStyle = "#f8fafc"; g.fillRect(0, 0, W, h); g.fillStyle = "#0e7490"; g.fillRect(0, 0, W, h * 0.18); text(g, [["CITY BUS", h * 0.09, 74, "#fff"], ...["Downtown", "Old Town", "Maple School", "Airport", "Sunny Bay"].map((t, i): [string, number, number, string, number] => [t, h * (0.3 + i * 0.13), 56, "#0f172a", 600])], W / 2); }, 1.1, y + 1.45, -0.71, 0, 0.3, 512);
}

/** Seafront pavement and its lamps; the beach itself is in sea.ts. */
export function promenade(c: Chunk, m: Materials, lamps: THREE.Vector3[]) {
  const { b } = c, L = 1000;
  b.at(0, 0, 0);
  b.box(m.curb, L, CURB - 0.01, SAND - PROMENADE, 0, 0, (SAND + PROMENADE) / 2); b.add(m.pavement, metricBox(L, 0.01, SAND - PROMENADE - 0.3, 3), 0, CURB - 0.005, (SAND + PROMENADE) / 2 - 0.1);
  for (let x = -174; x <= 166; x += 17) if (Math.abs(x) > 6) { streetLamp(b, m, x, PROMENADE + 1, Math.PI); lamps.push(new THREE.Vector3(x, 4.6, PROMENADE + 1)); }
}
