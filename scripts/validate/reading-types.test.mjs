import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DEFAULT_READING_TYPE, readingTypeLabel } from "../../src/lib/reading-types.ts";

const dir = new URL("../../content/reading/", import.meta.url);

test("every reading passage type has a Vietnamese label", () => {
  const types = new Set(
    fs.readdirSync(dir)
      .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
      .flatMap((f) => JSON.parse(fs.readFileSync(new URL(f, dir), "utf8")))
      .map((p) => p.passage_type),
  );
  assert.ok(types.size > 0);
  const missing = [...types].filter((t) => readingTypeLabel(t) === DEFAULT_READING_TYPE);
  assert.deepEqual(missing, []);
});

test("unknown types never show the raw code", () => {
  assert.equal(readingTypeLabel("brand_new_thing"), DEFAULT_READING_TYPE);
  assert.equal(readingTypeLabel(null), DEFAULT_READING_TYPE);
});
