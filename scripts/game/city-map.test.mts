import test from "node:test";
import assert from "node:assert/strict";
import { BUS_STOPS, NPC_SPOTS, PIER, SHOPS, WORLD, clampToWorld, doorOf, groundHeight, insideShop, onPier, toWorld } from "../../src/components/game/engine/layout.ts";
import { DISTRICTS, MISSIONS, PLACES } from "../../src/lib/game/data.ts";
import { NPCS } from "../../src/lib/game/npcs.ts";
import fs from "node:fs";

const rect = (s: (typeof SHOPS)[number]) => {
  const [x0, z0] = toWorld(s, -s.w / 2, 0), [x1, z1] = toWorld(s, s.w / 2, -s.d);
  return { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1) };
};

test("everyone has a place to stand, inside the world and inside their own building", () => {
  for (const n of NPCS) {
    const s = NPC_SPOTS[n.id];
    assert.ok(s, `${n.id} has no spot`);
    const p = { x: s.x, z: s.z };
    clampToWorld(p);
    assert.deepEqual(p, { x: s.x, z: s.z }, `${n.id} stands outside the world`);
    if (SHOPS.some((x) => x.id === n.place)) assert.equal(insideShop(s.x, s.z)?.id, n.place, `${n.id} is not in ${n.place}`);
    assert.ok(fs.existsSync(`public/game/people/${n.model}.glb`), n.model);
  }
  assert.equal(new Set(NPCS.map((n) => n.id)).size, NPCS.length);
  assert.equal(new Set(NPCS.map((n) => n.model)).size, NPCS.length, "two people share a face");
});

test("people do not stand on top of each other", () => {
  for (const a of NPCS) for (const b of NPCS) if (a.id < b.id) assert.ok(Math.hypot(NPC_SPOTS[a.id].x - NPC_SPOTS[b.id].x, NPC_SPOTS[a.id].z - NPC_SPOTS[b.id].z) > 3, `${a.id} and ${b.id}`);
});

test("buildings do not overlap and every place can be reached", () => {
  for (const a of SHOPS) for (const b of SHOPS) if (a.id < b.id) {
    const p = rect(a), q = rect(b);
    assert.ok(p.x1 <= q.x0 + 0.01 || q.x1 <= p.x0 + 0.01 || p.z1 <= q.z0 + 0.01 || q.z1 <= p.z0 + 0.01, `${a.id} overlaps ${b.id}`);
  }
  for (const p of PLACES) {
    const d = doorOf(p.id), at = { x: d.x, z: d.z };
    clampToWorld(at);
    assert.deepEqual(at, { x: d.x, z: d.z }, p.id);
    assert.equal(insideShop(d.x, d.z), undefined, `the door of ${p.id} is inside a building`);
  }
});

test("every district has places, people, missions and a bus stop", () => {
  for (const d of DISTRICTS) {
    const here = PLACES.filter((p) => p.district === d.id).map((p) => p.id);
    assert.ok(here.length > 1, d.id);
    assert.ok(NPCS.some((n) => here.includes(n.place)) && MISSIONS.some((m) => here.includes(m.place)), d.id);
    assert.ok(BUS_STOPS.some((b) => b.id === d.id && here.includes(b.place)), `${d.id} bus`);
  }
});

test("the shore and the pier keep the player out of deep water", () => {
  const walk = (x: number, z: number) => { const p = { x, z }; clampToWorld(p); return p; };
  assert.equal(walk(60, 400).z, WORLD.sea);
  assert.ok(groundHeight(60, WORLD.sea) > -0.9);
  assert.ok(onPier(0, 170) && walk(30, 200).z <= PIER.end && walk(0, 400).z < PIER.end && Math.abs(walk(3.95, 170).x) < PIER.w);
  assert.equal(walk(-900, -900).x, WORLD.west);
});
