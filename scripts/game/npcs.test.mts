import test from "node:test";
import assert from "node:assert/strict";
import { NPCS } from "../../src/lib/game/npcs.ts";
import { ITEMS, MISSIONS, PLACES, HEROES } from "../../src/lib/game/data.ts";

test("every dialogue is reachable, finishable and uses known items, goals and places", () => {
  for (const n of NPCS) {
    const seen = new Set<string>(), goals = new Set<string>();
    const walk = (id: string) => {
      if (id === "end" || seen.has(id)) return;
      const beat = n.script[id];
      assert.ok(beat, `${n.id}: missing beat ${id}`);
      seen.add(id);
      for (const ch of beat.choices ?? []) {
        for (const fx of ch.fx ?? []) {
          if ("buy" in fx) { assert.ok(ITEMS.some((i) => i.id === fx.buy), fx.buy); assert.ok(n.sells?.includes(fx.buy), `${n.id} sells ${fx.buy}`); }
          if ("goal" in fx) { goals.add(fx.goal); assert.ok(n.goals.includes(fx.goal), `${n.id} goal ${fx.goal}`); }
          if ("shift" in fx) goals.add("shift");
          if ("ride" in fx) assert.ok(PLACES.some((p) => p.id === fx.ride));
        }
        walk(ch.to);
      }
    };
    walk("start");
    assert.deepEqual(Object.keys(n.script).filter((k) => !seen.has(k)), [], `${n.id}: unreachable beats`);
    assert.deepEqual([...goals].sort(), [...n.goals].sort(), `${n.id}: goals`);
  }
});

test("missions point at the NPC that can complete them", () => {
  for (const m of MISSIONS) {
    const n = NPCS.find((x) => x.id === m.npc);
    assert.ok(n && n.goals.includes(m.id) && n.place === m.place, m.id);
  }
  assert.equal(new Set(HEROES.map((h) => h.model)).size, HEROES.length);
});
