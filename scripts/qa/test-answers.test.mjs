import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { acceptedAnswers, exceedsWordLimit, hasAnswer, isCorrectAnswer, isTextQuestion, wordCount } from '../../src/lib/test-answers.ts';

const gap = { question_type: 'gap_fill', correct_answer: 'rain water', answer_data: { accepted: ['rain water', 'rainwater'], max_words: 2 } };

test('text answers accept explicit alternatives and normalize case and whitespace', () => {
  assert.equal(isTextQuestion(gap), true);
  assert.deepEqual(acceptedAnswers(gap), ['rain water', 'rainwater']);
  for (const answer of ['Rain Water', '  RAIN  WATER ', 'rainwater']) assert.equal(isCorrectAnswer(gap, answer), true);
  for (const answer of ['rain', 'rain-water', 'rain water!', '', '   ', undefined]) assert.equal(isCorrectAnswer(gap, answer), false);
  assert.equal(hasAnswer('  '), false);
  assert.equal(wordCount('  long-term\tplan '), 2);
});

test('case sensitivity and word limits override otherwise accepted alternatives', () => {
  const q = { question_type: 'short_answer', correct_answer: 'Lake', answer_data: { accepted: ['Lake', 'the large lake'], case_sensitive: true, max_words: 2 } };
  assert.equal(isCorrectAnswer(q, ' Lake '), true);
  assert.equal(isCorrectAnswer(q, 'lake'), false);
  assert.equal(exceedsWordLimit(q, 'the large lake'), true);
  assert.equal(isCorrectAnswer(q, 'the large lake'), false);
  assert.equal(isCorrectAnswer({ question_type: 'short_answer', correct_answer: 'Lake' }, 'lake'), true);
});

test('TOEIC and structured choice keys retain exact matching', () => {
  for (const [type, key] of [[undefined, 'A'], ['mcq', 'B'], ['tfng', 'NG'], ['ynng', 'Y'], ['matching', 'iv']]) {
    const q = { question_type: type, correct_answer: key, answer_data: { accepted: ['unrelated'] } };
    assert.equal(isTextQuestion(q), false);
    assert.equal(isCorrectAnswer(q, key), true);
    assert.equal(isCorrectAnswer(q, ` ${key} `), false);
    assert.equal(isCorrectAnswer(q, 'unrelated'), false);
    assert.equal(isCorrectAnswer(q, ''), false);
  }
});

for (const slug of ['qe-ielts-ar-001', 'qe-ielts-ar-002']) {
  test(`${slug}: all 40 questions grade consistently after JSON persistence`, () => {
    const data = JSON.parse(readFileSync(new URL(`../../content/tests/ielts/${slug}.json`, import.meta.url), 'utf8'));
    const questions = data.groups.flatMap(group => group.questions);
    assert.equal(questions.length, 40);
    const answers = {};
    for (const q of questions) {
      if (isTextQuestion(q)) {
        for (const answer of acceptedAnswers(q)) assert.equal(isCorrectAnswer(q, answer), true, `Q${q.number}: ${answer}`);
        const alternate = acceptedAnswers(q).at(-1);
        answers[q.number] = q.answer_data?.case_sensitive ? alternate : ` ${alternate.toUpperCase()} `;
      } else {
        assert.ok(q.options.some(option => option.key === q.correct_answer));
        answers[q.number] = q.correct_answer;
      }
    }
    const restored = JSON.parse(JSON.stringify(answers));
    assert.equal(questions.filter(q => isCorrectAnswer(q, restored[q.number])).length, 40);
    delete restored[questions[0].number];
    restored[questions[1].number] = 'invalid answer';
    assert.equal(questions.filter(q => isCorrectAnswer(q, restored[q.number])).length, 38);
    assert.equal(questions.filter(q => hasAnswer(restored[q.number]) && !isCorrectAnswer(q, restored[q.number])).length, 1);
    assert.equal(questions.filter(q => !hasAnswer(restored[q.number])).length, 1);
  });
}

const { getStructuredExamScore, restoreAnswers, restorePracticeChecked, packPracticeAnswers } = await import('../../src/lib/test-answers.ts');
const makeQuestions = (n, part = 1, prefix = 'q') => Array.from({ length: n }, (_, i) => ({ id: `${prefix}${i}`, part, correct_answer: 'A' }));
const correctFirst = (qs, n) => Object.fromEntries(qs.slice(0, n).map(q => [q.id, 'A']));

test('IELTS skill estimates use separate published cutoffs and require 40 questions', () => {
  const qs = makeQuestions(40);
  const reading = { exam_type: 'ielts_academic_reading', total_questions: 40 };
  const listening = { ...reading, exam_type: 'ielts_listening' };
  for (const [n, r, l] of [[40,'9.0','9.0'], [38,'8.5','8.5'], [35,'8.0','8.0'], [32,'7.0','7.5'], [26,'6.0','6.5'], [19,'5.0','5.5'], [10,'4.0','<4.0'], [1,'<4.0','<4.0'], [0,'0.0','0.0']]) {
    const a = correctFirst(qs, n);
    assert.equal(getStructuredExamScore(reading, qs, a).value, r);
    assert.equal(getStructuredExamScore(listening, qs, a).value, l);
  }
  assert.equal(getStructuredExamScore(reading, qs, { q0: 'wrong' }).value, '<4.0');
  assert.equal(getStructuredExamScore(reading, qs.slice(0, 13), {}), null);
  assert.equal(getStructuredExamScore({ ...reading, exam_type: 'toeic_full' }, qs, {}), null);
});

test('VSTEP weights skills equally and THPT uses the complete test denominator', () => {
  const l = makeQuestions(35, 1, 'l');
  const r = makeQuestions(40, 4, 'r');
  const qs = [...l, ...r];
  const v = { exam_type: 'vstep', total_questions: 75, sections: [{ key: 'listening', parts: [1], count: 35 }, { key: 'reading', parts: [4], count: 40 }] };
  assert.equal(getStructuredExamScore(v, qs, correctFirst(l, 35)).value, 'Bậc 3');
  assert.equal(getStructuredExamScore(v, qs, { ...correctFirst(l, 35), ...correctFirst(r, 8) }).value, 'Bậc 4');
  assert.equal(getStructuredExamScore(v, qs, correctFirst(qs, 75)).value, 'Bậc 5');
  assert.equal(getStructuredExamScore(v, qs, {}).value, 'Dưới bậc 3');
  assert.equal(getStructuredExamScore({ ...v, sections: [] }, qs, {}), null);
  assert.equal(getStructuredExamScore(v, l, {}), null);
  const thpt = { exam_type: 'thpt', total_questions: 40 };
  assert.equal(getStructuredExamScore(thpt, r, correctFirst(r, 33)).value, '8.25/10');
  assert.equal(getStructuredExamScore(thpt, r.slice(0, 20), {}), null);
});

test('practice checked text survives JSON roundtrip, legacy choices remain revealed, submitted answers stay flat', () => {
  const qs = [{ ...gap, id: 'checked' }, { ...gap, id: 'draft' }, { ...gap, id: 'blank' }, { id: 'choice', correct_answer: 'A' }];
  const answers = { checked: 'rainwater', draft: 'rain', choice: 'A', blank: ' ' };
  const packed = JSON.parse(JSON.stringify(packPracticeAnswers(qs, answers, new Set(['checked', 'blank', 'missing', 'choice']))));
  assert.deepEqual([...restorePracticeChecked(qs, packed)], ['checked', 'choice']);
  assert.deepEqual(restoreAnswers(packed), answers);
  assert.deepEqual(packPracticeAnswers([qs[3]], { choice: 'A' }, new Set(['choice'])), { choice: 'A' });
  assert.deepEqual([...restorePracticeChecked(qs, answers)], ['choice']);
  assert.deepEqual([...restorePracticeChecked(qs, { ...answers, __practice_checked_v1: 'bad json' })], ['choice']);
});
