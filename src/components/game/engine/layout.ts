import type { PlaceId } from "@/lib/game/types";

// City plan in metres. +x is east, +z is south, so the minimap can draw it directly.
// The centre is nine blocks around a park. Around it: Old Town in the north, the airport in
// the east, the campus in the west and the beach with its pier in the south.

export const PITCH = 70;
export const HALF_BLOCK = 29; // block slab incl. sidewalk
export const LOT = 25; // building line
export const CURB = 0.12;

/** How far the player can go. The south side ends in the sea, see `clampToWorld`. */
export const WORLD = { west: -181, east: 170, north: -181, sea: 156 };
export const PROMENADE = 111; // seafront pavement starts here
export const SAND = 119;
export const SEA_LEVEL = -0.5;
/** Pier: a walkway of half-width `w`, then a wide platform of half-width `wide`. */
export const PIER = { w: 4, z0: SAND, z1: 182, wide: 20, end: 214, deck: 1.1 };
/** Ferris wheel on the pier platform. */
export const WHEEL = { x: 0, z: 200, r: 12.5, y: PIER.deck + 15.4, cabins: 14 };

/** Every city block, by grid position. */
export const BLOCKS: [number, number][] = [];
for (let j = -2; j <= 1; j++) for (let i = -2; i <= 2; i++) BLOCKS.push([i, j]);
export const isCentre = (i: number, j: number) => Math.abs(i) < 2 && Math.abs(j) < 2;

/** `h` is the ceiling height of the large halls; ordinary shops leave it out. */
export type ShopPlan = { id: PlaceId; x: number; z: number; rot: number; w: number; d: number; floors: number; style: number; h?: number; old?: boolean };

const Q = Math.PI / 2;
export const SHOPS: ShopPlan[] = [
  { id: "clothes", x: -17, z: -45, rot: 0, w: 15.4, d: 13, floors: 4, style: 1 },
  { id: "cafe", x: 0, z: -45, rot: 0, w: 16, d: 13, floors: 3, style: 0 },
  { id: "restaurant", x: 17, z: -45, rot: 0, w: 15.4, d: 13, floors: 5, style: 2 },
  { id: "market", x: 45, z: -12.6, rot: -Q, w: 23, d: 14, floors: 2, style: 4 },
  { id: "hotel", x: 45, z: 12.6, rot: -Q, w: 23, d: 14, floors: 12, style: 3 },
  { id: "library", x: 17, z: 45, rot: Q * 2, w: 15.4, d: 13, floors: 2, style: 2 },
  { id: "clinic", x: 0, z: 45, rot: Q * 2, w: 15.4, d: 13, floors: 5, style: 4 },
  { id: "police", x: -17, z: 45, rot: Q * 2, w: 15.4, d: 13, floors: 3, style: 1 },
  { id: "office", x: -45, z: 12.6, rot: Q, w: 23, d: 14, floors: 14, style: 3 },
  { id: "station", x: -45, z: -12.6, rot: Q, w: 23, d: 14, floors: 2, style: 0 },
  // Old Town, around the market square
  { id: "museum", x: 0, z: -148, rot: 0, w: 34, d: 20, floors: 0, style: 0, h: 7 },
  { id: "bank", x: -45, z: -127.4, rot: Q, w: 23, d: 14, floors: 3, style: 0, old: true },
  { id: "post", x: -45, z: -152.6, rot: Q, w: 23, d: 14, floors: 2, style: 1, old: true },
  { id: "bakery", x: 45, z: -127.4, rot: -Q, w: 23, d: 14, floors: 2, style: 2, old: true },
  { id: "phone", x: 45, z: -152.6, rot: -Q, w: 23, d: 14, floors: 3, style: 1, old: true },
  // Campus
  { id: "school", x: -128, z: 0, rot: Q, w: 30, d: 15, floors: 2, style: 1, h: 4.1 },
  { id: "sports", x: -117, z: -83.5, rot: Q, w: 24, d: 24, floors: 0, style: 0, h: 5.6 },
  { id: "fire", x: -115, z: 70, rot: Q, w: 26, d: 18, floors: 1, style: 1, h: 5.4 },
  // Airport side
  { id: "airport", x: 119, z: 0, rot: -Q, w: 46, d: 32, floors: 0, style: 0, h: 8.5 },
  { id: "cinema", x: 115, z: 70, rot: -Q, w: 26, d: 18, floors: 0, style: 0, h: 5 },
];

export function toWorld(s: { x: number; z: number; rot: number }, lx: number, lz: number): [number, number] {
  const c = Math.round(Math.cos(s.rot)), n = Math.round(Math.sin(s.rot));
  return [s.x + lx * c + lz * n, s.z - lx * n + lz * c];
}

export type Spot = { x: number; z: number; rot: number };

export const COUNTER_Z = 4.2; // counter distance from the back wall

/** Where each NPC stands and which way they face (rot 0 = looking south). */
export const NPC_SPOTS: Record<string, Spot> = {
  tom: { x: 4.2, z: 13, rot: -0.6 },
  jamal: { x: -27.4, z: -7, rot: Q },
  frank: { x: -27.6, z: 10, rot: Q },
  joe: { x: -10, z: -122.6, rot: 0 },
  mike: { x: 116.2, z: -64, rot: -Q },
  lily: { x: -16, z: 122.4, rot: Math.PI },
  dylan: { x: 31.4, z: 128.5, rot: Math.PI - 0.3 },
  timmy: { x: -45, z: 127, rot: Math.PI + 0.3 },
  pete: { x: 15.5, z: 210.6, rot: -0.35 },
};
const COUNTER_NPC: [string, PlaceId, number][] = [
  ["emma", "cafe", 0], ["daniel", "restaurant", -3.2], ["chloe", "clothes", 0], ["grace", "market", 0], ["olivia", "hotel", 0],
  ["wilson", "library", 0], ["patel", "clinic", 0], ["brooks", "police", 0], ["carter", "office", 0], ["rosa", "station", 0],
  ["henry", "bank", 0], ["nora", "post", 0], ["rosie", "bakery", 0], ["sam", "phone", 0], ["theo", "cinema", 0],
];
for (const [id, shop, lx] of COUNTER_NPC) {
  const s = SHOPS.find((p) => p.id === shop)!;
  const [x, z] = toWorld(s, lx, id === "daniel" ? -4.6 : -s.d + COUNTER_Z - 1.15);
  NPC_SPOTS[id] = { x, z, rot: s.rot };
}
/** People in the large halls: shop, position in shop coordinates, turn away from the door axis. */
const HALL_NPC: [string, PlaceId, number, number, number][] = [
  ["sophie", "museum", -3.4, -3.6, 0.3], ["lee", "school", 2.2, -12.4, 0], ["tara", "sports", -4, -4.6, 0.2], ["reyes", "fire", 4.6, -4, 0],
  ["amelia", "airport", -9, -13.3, 0], ["max", "airport", 10.6, -10.8, -0.3], ["blake", "airport", 3.5, -24, 0.2],
];
for (const [id, shop, lx, lz, turn] of HALL_NPC) {
  const s = SHOPS.find((p) => p.id === shop)!, [x, z] = toWorld(s, lx, lz);
  NPC_SPOTS[id] = { x, z, rot: s.rot + turn };
}

/** Arrival points of the places that are not a building. */
const OUTDOOR: Partial<Record<PlaceId, Spot>> = {
  taxi: { x: -26.6, z: 4, rot: -Q },
  park: { x: 0, z: 8, rot: 0 },
  square: { x: 0, z: -114, rot: Math.PI },
  site: { x: 113.4, z: -64, rot: Q },
  beach: { x: 0, z: 113.5, rot: 0 },
  pier: { x: 0, z: 121, rot: 0 },
};
/** Point on the sidewalk in front of a place, used for taxis and mission markers. */
export function doorOf(id: PlaceId): Spot {
  const s = SHOPS.find((p) => p.id === id);
  if (s) {
    const [x, z] = toWorld(s, 0, 2.2);
    return { x, z, rot: s.rot + Math.PI };
  }
  return OUTDOOR[id] ?? OUTDOOR.park!;
}

/** Bus shelters. `rot` points at the road. */
export const BUS_STOPS: (Spot & { id: string; place: PlaceId })[] = [
  { id: "center", place: "park", x: 18.5, z: 26.7, rot: 0 },
  { id: "oldtown", place: "square", x: 18.5, z: -113.3, rot: 0 },
  { id: "campus", place: "school", x: -113.3, z: 16, rot: Q },
  { id: "airport", place: "airport", x: 113.3, z: 16, rot: -Q },
  { id: "beach", place: "beach", x: 18.5, z: 113.4, rot: Math.PI },
];

export const SPAWN: Spot = { x: 0, z: -26.4, rot: Math.PI };
export const PLAYER_CAR: Spot = { x: 8, z: -30.3, rot: Q };
export const TAXI: Spot = { x: -30.3, z: 11, rot: Math.PI };

/** Which shop interior a point is in, if any. */
export function insideShop(x: number, z: number): ShopPlan | undefined {
  return SHOPS.find((s) => {
    const c = Math.round(Math.cos(s.rot)), n = Math.round(Math.sin(s.rot));
    const dx = x - s.x, dz = z - s.z;
    const lx = dx * c - dz * n, lz = dx * n + dz * c;
    return Math.abs(lx) < s.w / 2 && lz < 0 && lz > -s.d;
  });
}

export const onPier = (x: number, z: number) => z > PIER.z0 && z < PIER.end && Math.abs(x) < (z > PIER.z1 ? PIER.wide : PIER.w);

/** The beach falls away ever faster until it disappears under the water. */
export const sandHeight = (z: number) => 0.1 - (Math.max(0, z - 124) / 34) ** 2 * 0.9;

export function groundHeight(x: number, z: number) {
  if (onPier(x, z)) return CURB + (PIER.deck - CURB) * Math.min(1, (z - PIER.z0) / 12);
  if (z > SAND) return sandHeight(z);
  if (z > PROMENADE) return CURB;
  const bx = Math.abs(x - Math.round(x / PITCH) * PITCH), bz = Math.abs(z - Math.round(z / PITCH) * PITCH);
  return bx < HALF_BLOCK && bz < HALF_BLOCK ? CURB : 0;
}

/** Keeps a point inside the city, on the beach or on the pier. */
export function clampToWorld(p: { x: number; z: number }, r = 0.3) {
  p.z = Math.max(WORLD.north, p.z);
  if (p.z > WORLD.sea && Math.abs(p.x) < PIER.wide) {
    if (p.z > PIER.z1 - 0.5) { p.x = Math.min(PIER.wide - r, Math.max(-PIER.wide + r, p.x)); p.z = Math.min(PIER.end - r, p.z); }
    else if (Math.abs(p.x) < PIER.w + 1) p.x = Math.min(PIER.w - r, Math.max(-PIER.w + r, p.x));
    else p.z = WORLD.sea;
    return;
  }
  p.x = Math.min(WORLD.east, Math.max(WORLD.west, p.x));
  p.z = Math.min(WORLD.sea, p.z);
}
