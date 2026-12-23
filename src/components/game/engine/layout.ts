import type { PlaceId } from "@/lib/game/types";

// City plan in metres. Nine blocks around a central park; every shop faces the park.
// +x is east, +z is south, so the minimap can draw it directly.

export const PITCH = 70;
export const HALF_BLOCK = 29; // block slab incl. sidewalk
export const LOT = 25; // building line
export const EDGE = 113; // how far the player can go
export const CURB = 0.12;

export type ShopPlan = { id: PlaceId; x: number; z: number; rot: number; w: number; d: number; floors: number; style: number };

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
};
const COUNTER_NPC: [string, PlaceId, number][] = [
  ["emma", "cafe", 0], ["daniel", "restaurant", -3.2], ["chloe", "clothes", 0], ["grace", "market", 0], ["olivia", "hotel", 0],
  ["wilson", "library", 0], ["patel", "clinic", 0], ["brooks", "police", 0], ["carter", "office", 0], ["rosa", "station", 0],
];
for (const [id, shop, lx] of COUNTER_NPC) {
  const s = SHOPS.find((p) => p.id === shop)!;
  const [x, z] = toWorld(s, lx, id === "daniel" ? -4.6 : -s.d + COUNTER_Z - 1.15);
  NPC_SPOTS[id] = { x, z, rot: s.rot };
}

/** Point on the sidewalk in front of a place, used for taxis and mission markers. */
export function doorOf(id: PlaceId): Spot {
  const s = SHOPS.find((p) => p.id === id);
  if (s) {
    const [x, z] = toWorld(s, 0, 2.2);
    return { x, z, rot: s.rot + Math.PI };
  }
  return id === "taxi" ? { x: -26.6, z: 4, rot: -Q } : { x: 0, z: 8, rot: 0 };
}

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

export function groundHeight(x: number, z: number) {
  const bx = Math.abs(x - Math.round(x / PITCH) * PITCH), bz = Math.abs(z - Math.round(z / PITCH) * PITCH);
  return bx < HALF_BLOCK && bz < HALF_BLOCK ? CURB : 0;
}
