import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { registerHooks } from "node:module";
import { memoryDatabase } from "../d1-local.mjs";
import { serviceClient } from "../db.mjs";
import { createAttempt, phases, recover } from "../../src/lib/sw-exam.ts";

// Node's native TypeScript loader needs an extension. Limit this hook to app modules.
registerHooks({ resolve(specifier, context, nextResolve) {
  if (context.parentURL?.includes("/src/lib/") && specifier.startsWith("./") && !/\.[a-z]+$/i.test(specifier)) return nextResolve(specifier + ".ts", context);
  return nextResolve(specifier, context);
} });
const { assembleNativeExam } = await import("../../src/lib/sw-native-assembly.ts");
const { decodeNativeAttempt, encodeNativeAttempt, mediaPath, recordingPath } = await import("../../src/lib/sw-native.ts");
const { checkNativeMedia, startNativeAttempt, persistNativeAttempt } = await import("../../src/lib/sw-native-client.ts");

const sha = text => createHash("sha256").update(text).digest("hex");
function fixture(slug = "qe-sw-001") {
  const read = path => JSON.parse(readFileSync(new URL("../../content/" + path, import.meta.url), "utf8"));
  const task_payload = JSON.stringify([read(`speaking/${slug}.json`), read(`writing/${slug}.json`)]);
  const manifest_payload = JSON.stringify(read(`tests/_specs/${slug}.manifest.json`));
  const row = { revision: sha(task_payload), manifest_sha256: sha(manifest_payload), task_payload, manifest_payload };
  return { row, exam: assembleNativeExam(slug, row, path => `http://mock.invalid/${path}`) };
}

test("native exact revision assembly, 14 revision-bound media objects, native timing", () => {
  for (const slug of ["qe-sw-001", "qe-sw-002"]) {
    const { row, exam } = fixture(slug);
    assert.equal(exam.speaking.length, 11);
    assert.equal(exam.writing.length, 8);
    assert.equal(Object.keys(exam.media).length, 14);
    assert.equal(Object.values(exam.media).filter(url => url.endsWith(".webp")).length, 7);
    assert.equal(Object.values(exam.media).filter(url => url.endsWith(".mp3")).length, 7);
    assert.ok(Object.values(exam.media).every(url => url.includes(`/${row.revision}/${row.manifest_sha256}/`)));
    assert.deepEqual(phases(exam).filter(p => p.kind === "question").map(p => [p.task + 1, p.repeat]), [[5,1],[6,1],[7,1],[8,1],[9,1],[10,2],[11,1]]);
    assert.throws(() => assembleNativeExam(slug, { ...row, manifest_payload: row.manifest_payload + " " }, path => path));
    assert.throws(() => assembleNativeExam(slug, { ...row, task_payload: row.task_payload + " " }, path => path));
    assert.throws(() => mediaPath(exam, `${slug}-s01`, "audio"));
    assert.throws(() => mediaPath(exam, `${slug}-s05`, "image"));
    assert.throws(() => mediaPath(exam, "qe-sw-999-s03", "image"));
  }
});

test("native state round trips and rejects legacy, corrupt, wrong revision and status", () => {
  const { exam } = fixture();
  const initial = createAttempt(exam, "attempt-1", Date.now() - 1000);
  const state = { ...initial, answers: { [exam.writing[0].slug]: "My sentence." }, recorded: [exam.speaking[0].slug], notes: { [exam.speaking[0].slug]: "Review." } };
  const row = { id: state.id, test_id: "test-1", sw_revision_id: "rev-1", ...encodeNativeAttempt(state, exam) };
  assert.deepEqual(decodeNativeAttempt(row, exam, "rev-1"), state);
  assert.equal(decodeNativeAttempt(row, exam, "rev-2"), null);
  assert.equal(decodeNativeAttempt({ ...row, sw_revision_id: null }, exam, "rev-1"), null);
  assert.equal(decodeNativeAttempt({ ...row, status: "submitted" }, exam, "rev-1"), null);
  assert.equal(decodeNativeAttempt({ ...row, answers: { __sw_state: "{}" } }, exam, "rev-1"), null);
  const bad = { ...state, recorded: ["foreign-task"] };
  assert.equal(decodeNativeAttempt({ ...row, ...encodeNativeAttempt(bad, exam) }, exam, "rev-1"), null);
  const finished = recover(state, exam, state.createdAt + 4800000);
  const submitted = encodeNativeAttempt(finished, exam);
  assert.equal(submitted.status, "submitted");
  assert.ok(submitted.time_spent_seconds <= 4800);
  assert.deepEqual(decodeNativeAttempt({ ...row, ...submitted }, exam, "rev-1"), finished);
});

test("native preflight checks all expected media without starting an attempt", async () => {
  const { exam } = fixture();
  const seen = new Set();
  const good = async (url, options) => {
    assert.equal(options.method, "HEAD");
    seen.add(url);
    return new Response(null, { headers: { "content-type": url.endsWith(".webp") ? "image/webp" : "audio/mpeg" } });
  };
  await checkNativeMedia(exam, good);
  assert.equal(seen.size, 14);
  await assert.rejects(checkNativeMedia(exam, async () => new Response(null, { status: 404 })));
  await assert.rejects(checkNativeMedia(exam, async () => new Response(null, { headers: { "content-type": "text/html" } })));
  await assert.rejects(checkNativeMedia({ ...exam, media: {} }, good));
});

// Exercise the real query builder and engine against in-memory SQLite, with an in-memory recording store.
function mockClient() {
  const database = memoryDatabase(), service = serviceClient(database), objects = new Map();
  // The publication rules have their own test in d1.test.mjs; only the attempt row matters here.
  database.sqlite.exec(`DROP TRIGGER sw_attempt_start;
    INSERT INTO auth_users (id, email) VALUES ('owner-1', 'owner@example.test');
    INSERT INTO tests (id, slug, title) VALUES ('test-1', 'test-1', 'Test');`);
  const row = () => {
    const found = database.sqlite.prepare("SELECT * FROM test_attempts").get();
    return { ...found, parts: JSON.parse(found.parts), answers: JSON.parse(found.answers) };
  };
  const recordings = {
    async upload(path, blob) {
      if (objects.has(path)) return { error: new Error("already exists") };
      objects.set(path, blob);
      return { error: null };
    },
    async download(path) { return { data: objects.get(path) ?? null }; },
  };
  return { client: { from: service.from, recordings }, objects, row };
}

test("native attempt insert, owner/revision scoped persistence, private recordings, retry and historical resume", async () => {
  const { exam } = fixture();
  const mock = mockClient();
  const native = { testId: "test-1", revisionId: "revision-1", userId: "owner-1", canStart: true, history: [] };
  const initial = createAttempt(exam, "attempt-1", Date.now());
  await startNativeAttempt(native, exam, initial, mock.client);
  await startNativeAttempt(native, exam, initial, mock.client); // identical retry after lost response
  assert.deepEqual(mock.row().parts, []);
  assert.equal(mock.row().sw_revision_id, native.revisionId);
  assert.equal(mock.row().user_id, native.userId);
  await assert.rejects(startNativeAttempt({ ...native, canStart: false }, exam, initial, mock.client));
  const slug = exam.speaking[0].slug;
  const audio = { slug, blob: new Blob(["original audio"], { type: "audio/webm" }) };
  const next = { ...initial, syncVersion: "version-2", phase: 2, recorded: [slug] };
  await persistNativeAttempt(native, exam, next, initial, [audio], mock.client);
  assert.ok(mock.objects.has(recordingPath(native.userId, initial.id, slug)));
  assert.equal(mock.row().answers.__sw_state, JSON.stringify(next));
  await persistNativeAttempt(native, exam, next, initial, [audio], mock.client); // retry same blob and state
  await assert.rejects(persistNativeAttempt(native, exam, next, initial, [{ slug, blob: new Blob(["changed audio"]) }], mock.client));
  await assert.rejects(persistNativeAttempt({ ...native, userId: "other" }, exam, next, initial, [], mock.client));
  await assert.rejects(persistNativeAttempt(native, exam, { ...initial, phase: 1 }, initial, [], mock.client));
  const finished = { ...recover(next, exam, next.createdAt + 4800000), syncVersion: "version-3" };
  const historical = { ...native, canStart: false };
  await persistNativeAttempt(historical, exam, finished, next, [], mock.client);
  assert.equal(mock.row().status, "submitted");
  const annotated = { ...finished, syncVersion: "version-4", notes: { [slug]: "Review note" } };
  await persistNativeAttempt(historical, exam, annotated, finished, [], mock.client);
  assert.deepEqual(decodeNativeAttempt(mock.row(), exam, native.revisionId), annotated);
  await assert.rejects(persistNativeAttempt(historical, exam, next, annotated, [], mock.client));
});
