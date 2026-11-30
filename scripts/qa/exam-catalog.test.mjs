import assert from 'node:assert/strict';
import test from 'node:test';
import { examRoute, filterExamTests } from '../../src/lib/exam-catalog.ts';
import { getPlacementResult } from '../../src/lib/test-answers.ts';

test('exam route aliases and filter intersections preserve legacy TOEIC', () => {
  assert.deepEqual(examRoute('ielts').types, ['ielts_academic_reading', 'ielts_listening']);
  assert.deepEqual(examRoute('placement').types, ['cefr_placement']);
  assert.equal(examRoute('constructor'), null);
  assert.equal(examRoute('invalid'), null);
  const legacy = { id: 1 };
  const ielts = { id: 2, exam_type: 'ielts_listening', difficulty: 3, level: 'B1' };
  const thpt = { id: 3, exam_type: 'thpt', difficulty: 3, level: 'B2' };
  const tests = [legacy, ielts, thpt];
  assert.deepEqual(filterExamTests(tests, { type: 'all', difficulty: '3', level: 'B1' }), [ielts]);
  assert.deepEqual(filterExamTests(tests, { type: 'toeic_full', difficulty: 'unknown', level: 'unknown' }), [legacy]);
  assert.deepEqual(filterExamTests(tests, { type: 'thpt', difficulty: '3', level: 'B1' }), []);
});

const placement = { exam_type: 'cefr_placement', total_questions: 60 };
const questions = Array.from({ length: 60 }, (_, i) => ({ id: String(i), part: 1, difficulty: Math.floor(i / 12) + 1, correct_answer: 'A', skill_tags: [i % 2 ? 'reading' : 'grammar'] }));

test('placement uses consecutive tier mastery and actual skill answers', () => {
  const answers = Object.fromEntries(questions.map((q, i) => [q.id, i < 12 || (i >= 24 && i < 36) || (i >= 12 && i < 20) ? 'A' : 'B']));
  const result = getPlacementResult(placement, questions, answers, 'exam');
  assert.equal(result.correct, 32);
  assert.equal(result.answered, 60);
  assert.equal(result.estimatedLevel, 'A1');
  assert.equal(result.studyLevel, 'A2');
  assert.deepEqual(result.tiers.map(t => t.correct), [12, 8, 12, 0, 0]);
  assert.equal(getPlacementResult(placement, questions, { ...answers, 20: 'A' }, 'exam').estimatedLevel, 'B1');
  const grammarOnly = Object.fromEntries(questions.filter(q => q.skill_tags.includes('grammar')).map(q => [q.id, 'A']));
  assert.deepEqual(getPlacementResult(placement, questions, grammarOnly, 'exam').skills.map(s => [s.skill, s.correct, s.total]), [['reading', 0, 30], ['grammar', 30, 30]]);
});

test('placement does not infer CEFR from practice, incomplete metadata or empty attempts', () => {
  const answers = Object.fromEntries(questions.map(q => [q.id, 'A']));
  assert.equal(getPlacementResult(placement, questions, answers, 'exam').estimatedLevel, 'C1');
  assert.equal(getPlacementResult(placement, questions, answers, 'practice').estimatedLevel, null);
  assert.equal(getPlacementResult(placement, questions.slice(0, 59), answers, 'exam').estimatedLevel, null);
  assert.equal(getPlacementResult(placement, questions.map(q => ({ ...q, difficulty: undefined })), answers, 'exam').estimatedLevel, null);
  assert.equal(getPlacementResult(placement, questions, {}, 'exam').estimatedLevel, null);
  assert.equal(getPlacementResult(placement, questions, { 0: 'B' }, 'exam').estimatedLevel, 'Dưới A1');
  assert.equal(getPlacementResult(placement, [...questions.slice(0, 59), questions[0]], answers, 'exam'), null);
  assert.equal(getPlacementResult({ ...placement, exam_type: 'toeic_full' }, questions, answers, 'exam'), null);
});
