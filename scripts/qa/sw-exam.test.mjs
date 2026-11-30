import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { advance, createAttempt, information, phases, recover, spokenQuestion, wordCount, SECTION_SECONDS } from "../../src/lib/sw-exam.ts";

function load(slug) {
  const read = path => JSON.parse(readFileSync(new URL("../../content/" + path, import.meta.url), "utf8"));
  const speaking = read("speaking/" + slug + ".json");
  const writing = read("writing/" + slug + ".json");
  const manifest = read("tests/_specs/" + slug + ".manifest.json");
  assert.equal(createHash("sha256").update(JSON.stringify([speaking, writing])).digest("hex"), manifest.revision);
  return {
    slug, revision: manifest.revision, difficulty: manifest.difficulty,
    speaking: speaking.map((task, i) => ({ ...task, section: "speaking", number: i + 1, rubric: manifest.speaking.tasks[i].rubric })),
    writing: writing.map((task, i) => ({ ...task, section: "writing", number: i + 1, rubric: manifest.writing.tasks[i].rubric })),
  };
}
for (const slug of ["qe-sw-001", "qe-sw-002"]) {
  const exam = load(slug);
  const timeline = phases(exam);
  test(slug + " exact revision and timing blueprint", () => {
    assert.equal(exam.speaking.length, 11);
    assert.equal(exam.writing.length, 8);
    assert.deepEqual(timeline.filter(p => p.kind === "prep").map(p => p.seconds), [45,45,45,45,3,3,3,3,3,3,45]);
    assert.deepEqual(timeline.filter(p => p.kind === "record").map(p => p.seconds), [45,45,30,30,15,15,30,15,15,30,60]);
    assert.deepEqual(timeline.filter(p => p.kind === "preview").map(p => [p.task, p.seconds]), [[7,45]]);
    assert.deepEqual(timeline.filter(p => p.kind === "question").map(p => [p.task,p.repeat]), [[4,1],[5,1],[6,1],[7,1],[8,1],[9,2]]);
    assert.deepEqual(timeline.filter(p => p.kind === "write").map(p => [p.task,p.seconds]), [[0,480],[5,600],[6,600],[7,1800]]);
    assert.equal(timeline.filter(p => p.section === "writing").reduce((sum,p) => sum + p.seconds,0), SECTION_SECONDS.writing);
    assert.ok(timeline.filter(p => p.section === "speaking").reduce((sum,p) => sum + p.seconds,0) <= SECTION_SECONDS.speaking);
    assert.ok(!information(exam.speaking[7].prompt).includes("Caller:"));
    assert.ok(!spokenQuestion(exam.speaking[9]).includes("|"));
    assert.ok([...exam.speaking,...exam.writing].every(t => t.rubric.criteria.length > 0));
  });
  test(slug + " deadlines, reload, and group answers", () => {
    let attempt = createAttempt(exam, "test", 1000);
    assert.equal(attempt.sectionDeadline, 1201000);
    const recordIndex = timeline.findIndex(p => p.kind === "record");
    attempt = recover(attempt, exam, 46000);
    assert.equal(attempt.phase, recordIndex);
    attempt = recover(attempt, exam, 91000);
    assert.ok(attempt.interrupted.includes(exam.speaking[0].slug));
    while (timeline[attempt.phase]?.section === "speaking") attempt = advance(attempt, timeline, attempt.deadline);
    const writingStart = attempt.deadline - 120000;
    assert.equal(attempt.sectionDeadline, writingStart + 3600000);
    attempt = advance(attempt, timeline, attempt.deadline);
    assert.equal(attempt.deadline, writingStart + 600000);
    const deadline = attempt.deadline;
    attempt.answers[exam.writing[0].slug] = "First answer.";
    assert.equal(recover(attempt, exam, deadline - 1).deadline, deadline);
    attempt = recover(attempt, exam, deadline);
    assert.equal(timeline[attempt.phase].task, 5);
    assert.equal(attempt.answers[exam.writing[0].slug], "First answer.");
    attempt = recover(attempt, exam, writingStart + 3600000);
    assert.equal(attempt.phase, timeline.length);
  });
}
test("word count is a descriptive observation", () => {
  assert.equal(wordCount("  two\n words "), 2);
  assert.equal(wordCount(""), 0);
});
