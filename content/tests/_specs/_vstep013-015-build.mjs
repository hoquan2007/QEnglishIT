import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { questionFingerprint, validateContent } from '../../../scripts/validate/validate-content.mjs';
import { blindPack } from '../../../scripts/qa/review-tests.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const id = process.argv[2];
assert(['013','014','015'].includes(id));
const slug = 'qe-vstep-' + id;
const specs = 'content/tests/_specs';
const inputs = ['listening', 'reading'].map(x => specs + '/_vstep' + id + '-' + x + '.txt');
if (id === '013') inputs.push(specs + '/_vstep013-reading-completion.txt');
const absolute = p => path.join(root, p);
const read = p => fs.readFileSync(absolute(p), 'utf8').replace(/^\uFEFF/, '');
const sha = p => createHash('sha256').update(fs.readFileSync(absolute(p))).digest('hex');
const groups = [];
let number = 0;
for (const file of inputs) {
  let group;
  let language;
  for (const line of read(file).split(/\r?\n/).filter(Boolean)) {
    if (line.startsWith('@')) {
      const [part, topic] = line.slice(1).split('|');
      group = { part: Number(part), topic, questions: [] };
      groups.push(group);
      language = undefined;
    } else if (/^[EV]:/.test(line)) {
      language = line[0];
      group[language] = line.slice(2).trim().replaceAll('\\n', '\n');
    } else if (line.includes('~') && line.includes('|')) {
      language = undefined;
      const fields = line.split('|');
      assert([7,8].includes(fields.length), file + ': ' + line);
      const pairs = fields.slice(0, 6).map(x => x.split('~'));
      assert(pairs.every(x => x.length === 2 && x.every(Boolean)), file + ': ' + line);
      const [prompt, ...rest] = pairs;
      const choices = rest.slice(0, 4);
      assert.equal(new Set(choices.map(x => x[0])).size, 4);
      group.questions.push({number: ++number, prompt, choices, explanation: rest[4], skill: fields[6]});
    } else {
      assert(language && group, file + ': unexpected line ' + line);
      group[language] += '\n' + line;
    }
  }
}
assert.equal(number, 75);
const counts = Object.fromEntries([1,2,3,4].map(part => [part, groups.filter(g => g.part === part).reduce((sum,g) => sum + g.questions.length, 0)]));
assert.deepEqual(Object.values(counts), [8,12,15,40]);
assert.deepEqual(groups.map(g => g.questions.length), [...Array(8).fill(1), ...Array(3).fill(4), ...Array(3).fill(5), ...Array(4).fill(10)]);
assert(groups.every(g => g.E && g.V));

let state = Number(id) * 10000 + 1126;
function random() { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 2 ** 32; }
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const keys = 'ABCD';
const pool = counts => shuffle([...keys].flatMap((key, i) => Array(counts[i]).fill(key)));
let positions;
do { positions = [...pool([9,9,9,8]), ...pool([10,10,10,10])]; } while (/(.)\1\1\1/.test(positions.join('')));
const instructions = ['', 'Listen to each short recording and choose the best answer.', 'Listen to the conversation and choose the best answer for each question.', 'Listen to the talk and choose the best answer for each question.', 'Read the passage and choose the best answer for each question.'];
const normaliseSkill = skill => ({vocabulary:'vocab-in-context', main_idea:'main-idea', cause_effect:'cause-effect'}[skill] ?? skill);
const outputGroups = groups.map((g, index) => ({
  part:g.part, section:g.part === 4 ? 'reading' : 'listening', instructions:instructions[g.part],
  passage:g.part === 4 ? g.E : null, passage_vi:g.part === 4 ? g.V : null,
  transcript:g.part < 4 ? g.E : null, transcript_vi:g.part < 4 ? g.V : null,
  image_description:null, audio_duration_seconds:null, source:'original',
  questions:g.questions.map(q => {
    const answer = positions[q.number - 1];
    const distractors = shuffle(q.choices.slice(1));
    const ordered = [...keys].map(k => k === answer ? q.choices[0] : distractors.shift());
    const skill = normaliseSkill(q.skill);
    const difficulty = g.part === 1 ? 3 : g.part === 2 ? (skill === 'detail' ? 3 : 4) : g.part === 3 ? (skill === 'detail' ? 4 : 5) : index === 14 ? 3 : index === 17 ? 5 : 4;
    const item = {
      number:q.number, question_type:'mcq', question_text:q.prompt[0],
      options:ordered.map((c,i) => ({key:keys[i],text:c[0]})), correct_answer:answer,
      explanation:q.explanation.join('\n'),
      translation:[q.prompt[1], ...ordered.map((c,i) => '(' + keys[i] + ') ' + c[1])].join('\n'),
      difficulty, tags:[skill], skill_tags:[skill], source:'original'
    };
    item.fingerprint = questionFingerprint(item);
    return item;
  })
}));
const sections = [{key:'listening',title:'Listening',parts:[1,2,3],count:35,minutes:40},{key:'reading',title:'Reading',parts:[4],count:40,minutes:60}];
const test = {slug,title:'Đề luyện VSTEP ' + Number(id) + ' – Bậc 3–5',collection:'QEnglishIT Original VSTEP Practice',exam_type:'vstep',level:'B1-C1',cefr:'B2',difficulty:4,duration_minutes:100,total_questions:75,source:'original',status:'draft',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['VSTEP','listening','reading'],sections,groups:outputGroups};
const cp = 'content/tests/vstep/' + slug + '.json';
const sp = specs + '/' + slug + '.json';
const bp = 'content/_reviews/' + slug + '.blind.json';
const mp = specs + '/' + slug + '.manifest.json';
for (const p of [cp,sp,bp,mp]) assert(!fs.existsSync(absolute(p)), 'Refusing to overwrite ' + p);
const candidate = new Map(outputGroups.flatMap(g => g.questions).map(q => [q.fingerprint,q.number]));
assert.equal(candidate.size,75);
const normalizePassage = text => text.normalize('NFC').toLowerCase().replace(/\p{P}/gu,'').replace(/\s+/gu,' ').trim();
const targetPassages = new Map();
for (const group of groups) {
  for (const lang of ['E','V']) {
    const key = normalizePassage(group[lang]);
    assert(!targetPassages.has(key), 'Duplicate passage within exam');
    targetPassages.set(key, {topic:group.topic,language:lang});
  }
}
let scanned = 0, scannedFiles = 0, scannedPassages = 0, scannedTestQuestions = 0, scannedTestFiles = 0, scannedTestPassages = 0;
const passageCollisions = [];
const collisions = [];
function visit(value,file) {
  if (!value || typeof value !== 'object') return;
  if (Array.isArray(value)) { for (const item of value) visit(item,file); return; }
  for (const key of ['passage','transcript','passage_vi','transcript_vi']) {
    if (typeof value[key] !== 'string' || !value[key].trim()) continue;
    scannedPassages++;
    if (file.split(path.sep).includes('tests')) scannedTestPassages++;
    const hit = targetPassages.get(normalizePassage(value[key]));
    if (hit) passageCollisions.push({...hit,file,key});
  }
  if (Object.hasOwn(value,'question_text') && (Object.hasOwn(value,'correct_answer') || Object.hasOwn(value,'answer_data') || Object.hasOwn(value,'fingerprint'))) {
    scanned++;
    if (file.split(path.sep).includes('tests')) scannedTestQuestions++;
    const fingerprints = new Set([questionFingerprint(value), value.fingerprint].filter(Boolean));
    for (const fp of fingerprints) {
      const n = candidate.get(fp);
      if (n) collisions.push({number:n,file,other:value.number});
    }
  }
  for (const item of Object.values(value)) visit(item,file);
}
function scan(dir) {
  for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
    if (e.name.startsWith('_') || e.name === 'raw' || e.isSymbolicLink()) continue;
    const p = path.join(dir,e.name);
    if (e.isDirectory()) scan(p);
    else if (e.name.endsWith('.json')) {
      scannedFiles++;
      if (p.split(path.sep).includes('tests')) scannedTestFiles++;
      visit(JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),path.relative(root,p));
    }
  }
}
scan(absolute('content'));
assert.deepEqual(collisions,[]);
assert.deepEqual(passageCollisions,[]);
const blind = blindPack(test);
const serializedBlind = JSON.stringify(blind);
assert(!/"(?:correct_answer|explanation|translation|transcript_vi|passage_vi|fingerprint)"\s*:/.test(serializedBlind));
const dist = qs => Object.fromEntries([...keys].map(k => [k,qs.filter(x=>x===k).length]));
const provenance = 'AI-assisted original fictional practice material authored for QEnglishIT; no external exam items or source passages copied. Source registry key: original.';
const media = {listening:'Original English and Vietnamese scripts. Audio recordings and measured durations pending.',reading:'Original paragraph-aligned bilingual passages.'};
const wordCount = text => text.trim().split(/\s+/).length;
const specGroups = groups.map(g => ({part:g.part,topic:g.topic,range:[g.questions[0].number,g.questions.at(-1).number],format:['','Short recording','Dialogue','Talk','Reading passage'][g.part],english_word_count:wordCount(g.E)}));
const written = [];
function write(p,data) {
  fs.writeFileSync(absolute(p),JSON.stringify(data,null,2)+'\n',{encoding:'utf8',flag:'wx'});
  written.push(p);
}
try {
  write(cp,test);
  const validation = await validateContent(absolute(cp),{strict:true});
  assert.equal(validation.errors.length,0,JSON.stringify(validation.errors));
  write(bp,blind);
  const spec = {slug,exam_type:'vstep',source:'original',provenance,status:'draft',level:'B1-C1',difficulty:4,duration_minutes:100,sections,question_types:{mcq:75},answer_distribution_target:{A:19,B:19,C:19,D:18},answer_distribution:dist(positions),skills:[...new Set(outputGroups.flatMap(g=>g.questions.flatMap(q=>q.skills ?? q.skill_tags)))],difficulty_plan:'B1 short recordings and first passage; B2 dialogues and intermediate reading; B2-C1 talks and final passage.',media,groups:specGroups,review:{revision:blind.revision,independent_review:'pending',admin_sample_review:'pending',publication_ready:false,exam_sha256:sha(cp),blind_sha256:sha(bp)}};
  write(sp,spec);
  const manifest = {slug,revision:blind.revision,exam_type:'vstep',source:'original',provenance,total_questions:75,part_counts:counts,answer_distribution:{listening:dist(positions.slice(0,35)),reading:dist(positions.slice(35)),total:dist(positions)},maximum_answer_run:Math.max(...positions.join('').match(/(.)\1*/g).map(x=>x.length)),english_words:{listening:specGroups.filter(g=>g.part<4).reduce((s,g)=>s+g.english_word_count,0),reading:specGroups.filter(g=>g.part===4).map(g=>g.english_word_count)},content_path:cp,spec:sp,blind_pack:bp,independent_review:'pending',admin_sample_review:'pending',publication_ready:false,published:false,database_seeded:false,media,validation:{strict:true,errors:validation.errors.length,warnings:validation.warnings.map(w=>w.code)},local_fingerprints:{unique_target_questions:candidate.size,other_question_objects_scanned:scanned,other_files_scanned:scannedFiles,collisions:collisions.length,test_questions_scanned:scannedTestQuestions,test_files_scanned:scannedTestFiles,scope:'Active local content JSON excluding underscore and raw paths; stored and recomputed fingerprints of question objects with question_text and answer metadata'},local_passages:{unique_target_language_versions:targetPassages.size,other_passage_versions_scanned:scannedPassages,other_test_passage_versions_scanned:scannedTestPassages,collisions:passageCollisions.length,normalization:"NFC, lowercase, punctuation removed, whitespace collapsed; passage/transcript and Vietnamese counterparts"},sha256:Object.fromEntries([cp,sp,bp,...inputs,specs+"/_vstep013-015-build.mjs"].map(p=>[p,sha(p)]))};
  write(mp,manifest);
  assert.deepEqual(JSON.parse(read(bp)),blindPack(JSON.parse(read(cp))));
  console.log(JSON.stringify(manifest,null,2));
} catch (e) {
  for (const p of written) fs.unlinkSync(absolute(p));
  throw e;
}

