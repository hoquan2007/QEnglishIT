import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { questionFingerprint } from '../../../scripts/validate/validate-content.mjs';
import { blindPack } from '../../../scripts/qa/review-tests.mjs';
import { discoverContent } from '../../../scripts/qa/report.mjs';

const slug = 'qe-ielts-l-006';
const dir = import.meta.dirname;
const root = resolve(dir, '../../..');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const json = value => JSON.stringify(value, null, 2) + '\n';
const output = {
  exam: resolve(dir, '../ielts', `${slug}.json`),
  blind: resolve(dir, '../../_reviews', `${slug}.blind.json`),
  spec: resolve(dir, `${slug}.json`),
};
for (const path of Object.values(output)) assert(!existsSync(path), `Already exists: ${path}`);
const topics = ['Booking a birdwatching trip', 'Visiting a community materials exchange', 'Studying signs for a water refill station', 'Monitoring salt marsh restoration'];
const voices = [{ M: 'us_m', W: 'uk_f' }, { N: 'uk_m' }, { W: 'us_f', M: 'uk_m' }, { N: 'us_m' }];
const limits = ['NO MORE THAN TWO WORDS AND/OR A NUMBER', '', 'NO MORE THAN TWO WORDS', 'NO MORE THAN TWO WORDS'];
const viLimits = ['Tối đa hai từ và/hoặc một số', '', 'Tối đa hai từ', 'Tối đa hai từ'];
const instructions = [
  'Questions 1–10: Complete the booking notes. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer. Điền ghi chú đặt chỗ, tối đa hai từ và/hoặc một số cho mỗi đáp án.',
  'Questions 11–15: Choose the correct letter, A, B or C. Questions 16–20: Match each activity with a location, A–F. Use each letter at most once. Câu 11–15 chọn A, B hoặc C. Câu 16–20 ghép mỗi hoạt động với một địa điểm A–F, mỗi chữ cái dùng tối đa một lần.',
  'Questions 21–25: Choose the correct letter, A, B or C. Questions 26–30: Write NO MORE THAN TWO WORDS for each answer. Câu 21–25 chọn A, B hoặc C. Câu 26–30 trả lời tối đa hai từ cho mỗi đáp án.',
  'Questions 31–40: Complete the lecture notes. Write NO MORE THAN TWO WORDS for each answer. Điền ghi chú bài giảng, tối đa hai từ cho mỗi đáp án.',
];
const locations = ['Meeting room~Phòng họp', 'Timber shed~Kho gỗ', 'Loading yard~Sân bốc dỡ', 'Covered porch~Hiên có mái che', 'Upstairs office~Văn phòng tầng trên', 'Repair bay~Khu sửa chữa'];
const answerBank = {}, mcqDistribution = { A: 0, B: 0, C: 0 }, sourceFiles = [], sections = [];
const groups = topics.map((topic, i) => {
  const part = i + 1;
  const sourcePath = resolve(dir, `_ielts-l006-p${part}.txt`);
  const bytes = readFileSync(sourcePath);
  sourceFiles.push({ path: `content/tests/_specs/_ielts-l006-p${part}.txt`, sha256: sha(bytes) });
  const match = bytes.toString('utf8').replace(/\r\n/g, '\n').trim().match(/^@EN\n([\s\S]+)\n@VI\n([\s\S]+)\n@Q\n([\s\S]+)$/);
  assert(match, `Malformed source part ${part}`);
  const [, transcript, transcript_vi, rawQuestions] = match;
  const enTurns = transcript.split('\n'), viTurns = transcript_vi.split('\n');
  assert.equal(enTurns.length, viTurns.length);
  enTurns.forEach((line, j) => {
    const speaker = line.match(/^([MWN]): /)?.[1];
    assert(speaker && voices[i][speaker] && viTurns[j].startsWith(`${speaker}: `));
  });
  const formats = {};
  const questions = rawQuestions.split('\n').map((line, j) => {
    const number = i * 10 + j + 1;
    const [type, originalStem, viStem, key, ...fields] = line.split('|');
    const isText = ['gap_fill', 'short_answer'].includes(type);
    assert(isText || ['mcq', 'matching'].includes(type));
    assert.equal(fields.length, isText ? 3 : type === 'mcq' ? 5 : 2, `Q${number} field count`);
    const expected = part === 1 || part === 4 ? 'gap_fill' : j < 5 ? 'mcq' : part === 2 ? 'matching' : 'short_answer';
    assert.equal(type, expected);
    const optionPairs = type === 'mcq' ? fields.slice(0, 3) : type === 'matching' ? locations : [];
    const options = optionPairs.map((pair, k) => {
      assert.equal(pair.split('~').length, 2);
      return { key: 'ABCDEF'[k], text: pair.split('~')[0] };
    });
    const accepted = isText ? fields[0].split(';') : [];
    if (isText) {
      assert(accepted.includes(key));
      assert(accepted.every(a => a.trim() && a.trim().split(/\s+/).length <= 2));
    } else assert(options.some(o => o.key === key));
    if (type === 'mcq') mcqDistribution[key]++;
    formats[type] = (formats[type] ?? 0) + 1;
    answerBank[number] = key;
    const [exEN, exVI] = fields.slice(-2);
    return {
      number, part, question_type: type,
      question_text: isText ? `${originalStem} (${limits[i]}).` : originalStem,
      options, correct_answer: key,
      answer_data: isText ? { accepted, case_sensitive: false, max_words: 2 } : {},
      explanation: `EN: ${exEN}\nVI: ${exVI}`,
      translation: isText ? `${viStem} (${viLimits[i]}.)` : `${viStem}\n${optionPairs.map((pair, k) => `${'ABCDEF'[k]}. ${pair.split('~')[1]}`).join('\n')}`,
      difficulty: [3, 3, 4, 5][i], tags: ['IELTS', 'listening'],
      skill_tags: [type === 'matching' ? 'matching' : type === 'mcq' ? 'comprehension' : 'detail'],
      source: 'original', independent_review: 'pending',
    };
  });
  assert.equal(questions.length, 10);
  const word_count = enTurns.map(line => line.slice(3)).join(' ').split(/\s+/).length;
  const target_wpm = [125, 135, 140, 145][i];
  sections.push({ part, topic, questions: questions.map(q => q.number), formats, audio: {
    part, word_count, turn_count: enTurns.length, target_wpm, inter_turn_pause_seconds: 0.6,
    estimated_speech_seconds: Math.round(word_count * 60 / target_wpm + (enTurns.length - 1) * 0.6),
    planned_media_path: `media/tests/${slug}/g${part}.mp3`, audio_status: 'pending_generation',
    audio_url: null, actual_duration_seconds: null, speaker_voices: voices[i],
  } });
  return { part, section: 'listening', instructions: instructions[i], transcript, transcript_vi,
    passage: null, passage_vi: null, image_description: null, audio_url: null,
    audio_duration_seconds: null, speaker_voices: voices[i], source: 'original', questions };
});
const test = { slug, title: 'IELTS Listening 006 – Original Practice', collection: 'QEnglishIT Original IELTS Listening',
  exam_type: 'ielts_listening', level: 'B1-C1', cefr: 'B2', difficulty: 4, duration_minutes: 30,
  total_questions: 40, source: 'original', status: 'draft', is_published: false,
  independent_review: 'pending', admin_sample_review: 'pending', tags: ['IELTS', 'listening'],
  sections: [{ key: 'listening', title: 'Listening', parts: [1, 2, 3, 4], count: 40, minutes: 30 }], groups };
const fingerprints = new Set(groups.flatMap(g => g.questions.map(questionFingerprint)));
assert.equal(fingerprints.size, 40);
const transcripts = new Set(groups.map(g => g.transcript));
let scannedFiles = 0, scannedQuestions = 0, scannedTranscripts = 0;
for (const path of discoverContent(['tests'])) {
  scannedFiles++;
  const value = JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  for (const existing of Array.isArray(value) ? value : [value]) {
    assert.notEqual(existing.slug, slug);
    for (const group of existing.groups ?? []) {
      if (group.transcript) { scannedTranscripts++; assert(!transcripts.has(group.transcript), `Transcript overlap: ${path}`); }
      for (const q of group.questions ?? []) {
        scannedQuestions++;
        assert(!fingerprints.has(questionFingerprint(q)), `Fingerprint overlap: ${path} Q${q.number}`);
      }
    }
  }
}
const blind = blindPack(test);
const examBytes = json(test), blindBytes = json(blind);
const spec = { slug, exam_type: test.exam_type, difficulty: 4, duration_minutes: 30, total_questions: 40,
  provenance: { source_key: 'original', notes: 'Original bilingual scripts and questions. Fictional organizations, scenarios and illustrative monitoring programme; no copied IELTS material.', source_files: sourceFiles },
  sections, answer_bank: answerBank, mcq_distribution: mcqDistribution,
  duplicate_audit: { unique_fingerprints: fingerprints.size, scanned_files: scannedFiles, scanned_questions: scannedQuestions, scanned_transcripts: scannedTranscripts, exact_fingerprint_collisions: 0, exact_transcript_collisions: 0 },
  audio_plan: { status: 'pending_generation', target_session_seconds: 1800, notes: 'Speech durations are estimates. Allow question preview, checking and transitions; verify timing after synthesis. Questions are not spoken by TTS.' },
  review_status: { independent_answer_review: 'pending', admin_sample_review: 'pending' },
  review: { revision: blind.revision, exam_sha256: sha(examBytes), blind_sha256: sha(blindBytes), independent_review: 'pending', admin_sample_review: 'pending', publication_ready: false } };
writeFileSync(output.exam, examBytes, { flag: 'wx' });
writeFileSync(output.blind, blindBytes, { flag: 'wx' });
writeFileSync(output.spec, json(spec), { flag: 'wx' });
console.log(JSON.stringify({ output, ...spec.review, duplicate_audit: spec.duplicate_audit, mcqDistribution }, null, 2));
