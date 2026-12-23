import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateContent } from './validate/validate-content.mjs';

export const contentRoot = join(import.meta.dirname, '../content');
const hash = value => createHash('sha256').update(value).digest('hex');
const read = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const nonempty = value => typeof value === 'string' && value.trim().length > 0;
const pass = new Set(['pass','pass_with_note','pass_with_notes']);
const types = {
  speaking: ['read_aloud','read_aloud','describe_picture','describe_picture','respond_questions','respond_questions','respond_questions','respond_info','respond_info','respond_info','express_opinion'],
  writing: ['sentence_picture','sentence_picture','sentence_picture','sentence_picture','sentence_picture','respond_email','respond_email','opinion_essay'],
};
const prep = [45,45,45,45,3,3,3,3,3,3,45];
const response = [45,45,30,30,15,15,30,15,15,30,60];
const minutes = [1,2,1,2,2,10,10,30];

export function reviewStatus(slug, revision, tasks, review, manifestSha256, requiresManifestReview = false) {
  if (!review || review.slug !== slug || review.revision !== revision) return 'pending';
  if ((requiresManifestReview || Object.hasOwn(review,'manifest_sha256')) && review.manifest_sha256 !== manifestSha256) return 'pending';
  if (!['independent_productive_review','independent_productive_blind_review'].includes(review.review_type)
    || !Array.isArray(review.tasks) || review.tasks.length !== 19 || !pass.has(review.verdict ?? 'pass')) return 'fail';
  let noted = (review.verdict ?? 'pass') !== 'pass';
  for (const task of tasks.flat()) {
    const matches = review.tasks.filter(row => row?.slug === task.slug);
    if (matches.length !== 1) return 'fail';
    const row = matches[0];
    if (!pass.has(row.verdict) || (row.task_type != null && row.task_type !== task.task_type)
      || !['independent_response_or_check','prompt_and_stimulus','timing_check'].every(key => nonempty(row[key]))) return 'fail';
    for (const key of ['prep_seconds','response_seconds','time_minutes']) {
      if (row[key] != null && row[key] !== task[key]) return 'fail';
    }
    noted ||= row.verdict !== 'pass';
  }
  return noted ? 'pass_with_notes' : 'pass';
}

export function assembleSwDraft(slug, speaking, writing, manifest, review) {
  const check = (condition, detail) => { if (!condition) throw new Error(`${slug}: ${detail}`); };
  const tasks = [speaking,writing];
  const taskPayload = JSON.stringify(tasks);
  const manifestPayload = JSON.stringify(manifest);
  const revision = hash(taskPayload);
  const manifestSha256 = hash(manifestPayload);
  check(/^qe-sw-\d{3}$/.test(slug) && manifest.slug === slug && manifest.exam_type === 'toeic_sw'
    && manifest.source === 'original' && manifest.revision === revision && manifest.total_tasks === 19
    && Number.isInteger(manifest.difficulty) && manifest.difficulty >= 2 && manifest.difficulty <= 4
    && manifest.official_section_minutes?.speaking === 20 && manifest.official_section_minutes?.writing === 60, 'invalid manifest identity, revision or timing');
  check(manifest.speaking?.shared_information_read_seconds === 45
    && same(manifest.speaking.shared_information_questions,[8,9,10]) && manifest.speaking.repeat_question === 10
    && manifest.writing?.shared_picture_minutes === 8 && same(manifest.writing.shared_picture_questions,[1,2,3,4,5])
    && same(manifest.writing.individual_practice_allocation_minutes,minutes.slice(0,5)), 'invalid shared timing');
  for (const [section, items] of [['speaking',speaking],['writing',writing]]) {
    const expected = types[section], specs = manifest[section].tasks;
    check(Array.isArray(items) && items.length === expected.length && Array.isArray(specs) && specs.length === expected.length, `invalid ${section} count`);
    items.forEach((item,i) => {
      const spec = specs[i], type = expected[i], number = i+1;
      check(item.slug === `${slug}-${section[0]}${String(number).padStart(2,'0')}` && item.task_type === type
        && item.source === 'original' && spec.slug === item.slug && spec.type === type && spec.number === number
        && ['title','prompt','sample_answer','tips_md'].every(key => nonempty(item[key])), `invalid ${section} task ${number}`);
      const max = ['express_opinion','opinion_essay'].includes(type) ? 5 : type === 'respond_email' ? 4 : 3;
      check(spec.rubric?.max === max && Array.isArray(spec.rubric.criteria) && spec.rubric.criteria.length > 0
        && spec.rubric.criteria.every(nonempty) && nonempty(spec.rubric.guide), `invalid rubric ${item.slug}`);
      if (['describe_picture','sentence_picture'].includes(type)) check(nonempty(item.image_description), `missing picture stimulus ${item.slug}`);
      if (type === 'sentence_picture') check(Array.isArray(item.keywords) && item.keywords.length === 2
        && item.keywords.every(nonempty) && new Set(item.keywords).size === 2, `invalid picture keywords ${item.slug}`);
      check(section === 'speaking'
        ? item.prep_seconds === prep[i] && item.response_seconds === response[i] && spec.prep_seconds === prep[i] && spec.response_seconds === response[i]
        : item.time_minutes === minutes[i] && spec.time_minutes === minutes[i], `invalid timing ${item.slug}`);
    });
  }
  const independentStatus = reviewStatus(slug,revision,tasks,review,manifestSha256);
  return { slug, revision, manifestSha256, taskPayload, manifestPayload,
    evidence: independentStatus === 'pending' ? null : review, independentStatus, adminStatus: 'pending',
    speaking: speaking.length, writing: writing.length };
}

export function inventorySwDrafts(root = contentRoot, only) {
  const directory = join(root,'tests','_specs');
  const manifests = readdirSync(directory).filter(name => /^qe-sw-\d{3}\.manifest\.json$/.test(name)).sort();
  const slugs = new Set(manifests.map(name => name.split('.')[0]));
  for (const section of ['speaking','writing']) {
    for (const file of readdirSync(join(root,section)).filter(name => /^qe-sw-\d{3}\.json$/.test(name))) {
      slugs.add(file.split('.')[0]);
    }
  }
  if (only && !slugs.has(only)) throw new Error(`Unknown SW set: ${only}`);
  const drafts = [], incomplete = [];
  for (const slug of [...slugs].sort().filter(slug => !only || slug === only)) {
    const paths = ['speaking','writing'].map(section => join(root,section,slug+'.json'));
    const manifest = join(directory,slug+'.manifest.json');
    const missing = [...paths,manifest].filter(path => !existsSync(path));
    if (missing.length) {
      if (only) throw new Error(`${slug}: missing ${missing.join(', ')}`);
      incomplete.push({slug,missing});
      continue;
    }
    const review = join(root,'_reviews',slug+'.productive-review.json');
    drafts.push({ ...assembleSwDraft(slug,...paths.map(read),read(manifest),existsSync(review) ? read(review) : null), paths });
  }
  return { drafts,incomplete };
}
export const loadSwDrafts = (root = contentRoot, only) => inventorySwDrafts(root,only).drafts;

export function swSummary(drafts) {
  return { sets: drafts.length, speaking: drafts.reduce((n,d) => n+d.speaking,0), writing: drafts.reduce((n,d) => n+d.writing,0),
    tasks: drafts.reduce((n,d) => n+d.speaking+d.writing,0), objectiveQuestions:0,
    independent: Object.fromEntries(['pending','fail','pass','pass_with_notes'].map(status => [status,drafts.filter(d => d.independentStatus === status).length])),
    adminPending: drafts.length, revisions: drafts.map(({slug,revision,manifestSha256,independentStatus}) => ({slug,revision,manifestSha256,independentStatus})) };
}

export const isNativeSwTask = slug => /^qe-sw-\d+-[sw]\d+$/.test(slug ?? '');

// Count active, structurally valid revision membership only. Historical
// revisions and standalone copies cannot inflate the plan totals.
export function databaseSwSummary(tests, revisions, reviews, questions, groups, mediaRequirements = []) {
  const byRevision = new Map(revisions.map(r => [r.id,r]));
  const byReview = new Map(reviews.map(r => [r.id,r]));
  const valid = [], invalid = [], media = [];
  for (const t of tests.filter(t => t.exam_type === 'toeic_sw')) {
    try {
      const r = byRevision.get(t.sw_revision_id), v = byReview.get(t.sw_revision_id);
      if (!r || !v || r.test_id !== t.id || t.total_questions !== 19 || t.duration_minutes !== 80
        || questions.some(q => q.test_id === t.id) || groups.some(g => g.test_id === t.id)) throw new Error('missing revision/review or invalid parent membership');
      const tasks = JSON.parse(r.task_payload), manifest = JSON.parse(r.manifest_payload);
      const draft = assembleSwDraft(t.slug,...tasks,manifest,v.evidence);
      if (hash(r.task_payload) !== r.revision || draft.revision !== r.revision
        || hash(r.manifest_payload) !== r.manifest_sha256 || draft.manifestSha256 !== r.manifest_sha256) throw new Error('fingerprint mismatch');
      const status = reviewStatus(t.slug,r.revision,tasks,v.evidence,r.manifest_sha256,r.requires_manifest_review);
      if (status !== v.independent_status || !['pending','approved'].includes(v.admin_status)
        || (v.admin_status === 'approved' && !pass.has(status))
        || (t.is_published && v.admin_status !== 'approved')) throw new Error('invalid review or publication gate');
      const expectedMedia = tasks.flatMap((section, s) => section.flatMap((task, i) => {
        const kind = ['describe_picture','sentence_picture'].includes(task.task_type) ? 'image'
          : s === 0 && i >= 4 ? 'audio' : null;
        return kind ? [{ kind, task_slug:task.slug, path:`sw/${t.slug}/${r.revision}/${r.manifest_sha256}/${task.slug}.${kind === 'image' ? 'webp' : 'mp3'}` }] : [];
      }));
      const rows = mediaRequirements.filter(row => row.revision_id === r.id);
      const missing = expectedMedia.filter(expected => {
        const matches = rows.filter(row => row.path === expected.path);
        return matches.length !== 1 || matches[0].test_id !== t.id || matches[0].kind !== expected.kind
          || matches[0].task_slug !== expected.task_slug || matches[0].ready !== true;
      }).map(row => row.path);
      const ready = rows.length === 14 && missing.length === 0;
      media.push({slug:t.slug,revision:r.revision,manifestSha256:r.manifest_sha256,ready,missing,requirementRows:rows.length});
      if (t.is_published && !ready) throw new Error('published SW revision lacks complete revision-bound media');
      valid.push({...draft,independentStatus:status,adminStatus:v.admin_status,published:t.is_published});
    } catch (error) {
      invalid.push({slug:t.slug,reason:error.message});
    }
  }
  const activeIds = new Set(tests.filter(t=>t.exam_type==='toeic_sw').map(t=>t.sw_revision_id));
  return { ...swSummary(valid), adminPending:valid.filter(d=>d.adminStatus==='pending').length,
    adminApproved:valid.filter(d=>d.adminStatus==='approved').length,
    published:valid.filter(d=>d.published).length, draft:valid.filter(d=>!d.published).length,
    mediaReady:media.filter(row=>row.ready).length, media, invalid,
    historicalRevisions:revisions.filter(r=>!activeIds.has(r.id)).length };
}

const SECTIONS = [{ key:'speaking',title:'Speaking',count:11,minutes:20 },{ key:'writing',title:'Writing',count:8,minutes:60 }];
const must = async query => { const { data,error } = await query; if (error) throw new Error(error.message); return data; };

// Retry-safe import of one validated draft. All source fields and the rubric
// manifest are preserved; a new revision always becomes an unpublished draft.
export async function seedSwDraft(sb, d) {
  const source = await must(sb.from('content_sources').select('id').eq('key','original').maybeSingle());
  if (!source) throw new Error('Seed original content source first');
  const difficulty = JSON.parse(d.manifestPayload).difficulty;
  const find = () => must(sb.from('tests').select('id,exam_type,sw_revision_id,is_published').eq('slug',d.slug).maybeSingle());
  let parent = await find();
  if (!parent) {
    await must(sb.from('tests').insert({ slug:d.slug,title:`TOEIC Speaking & Writing ${d.slug.slice(-3)}`,collection:'QEnglishIT 2026',exam_type:'toeic_sw',
      difficulty,total_questions:19,duration_minutes:80,sections:SECTIONS,is_published:false,source_id:source.id }));
    parent = await find();
  }
  if (parent.exam_type !== 'toeic_sw') throw new Error(`${d.slug}: slug collides with another exam`);
  const revisions = await must(sb.from('sw_exam_revisions').select('id,revision,manifest_sha256,requires_manifest_review').eq('test_id',parent.id));
  let revision = revisions.find(r => r.revision === d.revision && r.manifest_sha256 === d.manifestSha256);
  // A review without a manifest hash identifies the tasks only, so a later
  // manifest-only revision needs a review that names the new manifest.
  if (!revision) revision = await must(sb.from('sw_exam_revisions').insert({ test_id:parent.id,revision:d.revision,manifest_sha256:d.manifestSha256,
    task_payload:d.taskPayload,manifest_payload:d.manifestPayload,requires_manifest_review:revisions.some(r => r.revision === d.revision) }).select('id,requires_manifest_review').single());
  const status = reviewStatus(d.slug,d.revision,JSON.parse(d.taskPayload),d.evidence,d.manifestSha256,revision.requires_manifest_review);
  const evidence = status === 'pending' ? null : d.evidence;
  const review = await must(sb.from('sw_exam_reviews').select('evidence').eq('id',revision.id).maybeSingle());
  if (!review) await must(sb.from('sw_exam_reviews').insert({ id:revision.id,independent_status:status,evidence }));
  // Stale evidence never replaces a valid review; changed evidence resets the approval.
  else if (status !== 'pending' && !same(review.evidence,evidence)) {
    await must(sb.from('sw_exam_reviews').update({ independent_status:status,evidence,admin_status:'pending' }).eq('id',revision.id));
  }
  if (parent.sw_revision_id !== revision.id) {
    await must(sb.from('tests').update({ sw_revision_id:revision.id,is_published:false,difficulty,total_questions:19,duration_minutes:80,sections:SECTIONS }).eq('id',parent.id));
  }
  return { testId:parent.id,revisionId:revision.id,status };
}

async function main() {
  const args = process.argv.slice(2);
  let only, execute = false;
  for (let i=0;i<args.length;i++) {
    const arg=args[i];
    if (arg==='--execute') execute=true;
    else if (arg==='--only' && args[i+1] && !args[i+1].startsWith('--')) only=args[++i];
    else throw new Error('Usage: node --env-file=.env.local scripts/seed-sw.mjs [--only qe-sw-NNN] [--execute]');
  }
  const { drafts,incomplete } = inventorySwDrafts(contentRoot,only);
  if (!drafts.length) throw new Error('No SW sets');
  const validation = await validateContent(drafts.flatMap(d=>d.paths),{strict:true});
  if (validation.errors.length) throw new Error(JSON.stringify(validation.errors,null,2));
  console.log(JSON.stringify({...swSummary(drafts),incomplete,validation:{errors:validation.errors.length,warnings:validation.warnings}},null,2));
  if (!execute) return console.log('Dry run: nothing written. Add --execute to import these drafts.');
  const { openDb } = await import('./db.mjs');
  const sb = await openDb();
  for (const d of drafts) console.log(d.slug,await seedSwDraft(sb,d));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode=1; });
}

