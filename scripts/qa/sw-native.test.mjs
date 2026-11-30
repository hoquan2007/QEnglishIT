import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { assembleSwDraft, loadSwDrafts, draftSql, reviewStatus, swSummary, databaseSwSummary, isNativeSwTask } from '../seed-sw.mjs';
import { validateContent } from '../validate/validate-content.mjs';

const drafts = loadSwDrafts();
const first = drafts[0];
const unpack = () => [...JSON.parse(first.taskPayload),JSON.parse(first.manifestPayload),structuredClone(first.evidence)];
const sha = text => createHash('sha256').update(text).digest('hex');

test('real SW drafts are complete, unique and strictly valid', async () => {
  const all = drafts.flatMap(d=>JSON.parse(d.taskPayload).flat());
  assert.equal(all.length,19*drafts.length);
  assert.equal(new Set(all.map(t=>t.slug)).size,all.length);
  assert.equal(swSummary(drafts).objectiveQuestions,0);
  for (const d of drafts) {
    assert.equal(d.revision,sha(d.taskPayload));
    assert.equal(d.manifestSha256,sha(d.manifestPayload));
    assert.equal(d.adminStatus,'pending');
    assert.equal(d.speaking,11);
    assert.equal(d.writing,8);
  }
  const result = await validateContent(drafts.flatMap(d=>d.paths),{strict:true});
  assert.deepEqual(result.errors,[]);
});

test('rejects wrong hashes, task membership and rubric/timing even if rehashed', () => {
  const args = unpack();
  args[0][0].prompt += ' changed';
  assert.throws(()=>assembleSwDraft(first.slug,...args),/revision/);
  const duplicate = unpack();
  duplicate[0][1].slug=duplicate[0][0].slug;
  duplicate[2].revision=sha(JSON.stringify(duplicate.slice(0,2)));
  assert.throws(()=>assembleSwDraft(first.slug,...duplicate),/task/);
  const timing = unpack();
  timing[2].speaking.tasks[0].prep_seconds=1;
  assert.throws(()=>assembleSwDraft(first.slug,...timing),/timing/);
  const rubric = unpack();
  rubric[2].writing.tasks[0].rubric.max=5;
  assert.throws(()=>assembleSwDraft(first.slug,...rubric),/rubric/);
});

test('review must cover exact revision, unique tasks, evidence and timing', () => {
  const [s,w,m,r]=unpack();
  const check=review=>reviewStatus(first.slug,m.revision,[s,w],review,first.manifestSha256);
  assert.match(check(r),/^pass/);
  assert.equal(check({...r,revision:'stale'}),'pending');
  assert.equal(check({...r,manifest_sha256:'stale'}),'pending');
  assert.equal(reviewStatus(first.slug,m.revision,[s,w],r,first.manifestSha256,true),'pending');
  assert.match(reviewStatus(first.slug,m.revision,[s,w],{...r,manifest_sha256:first.manifestSha256},first.manifestSha256,true),/^pass/);
  assert.equal(check({...r,tasks:r.tasks.slice(1)}),'fail');
  assert.equal(check({...r,tasks:[r.tasks[0],...r.tasks.slice(0,18)]}),'fail');
  for (const field of ['verdict','independent_response_or_check','prompt_and_stimulus','timing_check','prep_seconds']) {
    const bad=structuredClone(r);
    bad.tasks[0][field]=field==='prep_seconds'?99:'';
    assert.equal(check(bad),'fail');
  }
});

test('offline SQL export is deterministic, transactional and safely quotes payload', () => {
  assert.equal(draftSql(drafts),draftSql(loadSwDrafts()));
  assert.match(draftSql(drafts),/^begin;\n/);
  assert.equal((draftSql(drafts).match(/select public\.seed_sw_draft\(/g)||[]).length,drafts.length);
  assert.match(draftSql(drafts),/commit;\n$/);
  const sql=draftSql([{...first,taskPayload:'embedded $sw$ and $sw_$'}]);
  assert.ok(sql.includes('$sw__$embedded $sw$ and $sw_$$sw__$'));
});

test('QA counts active revisions only, identifies invalid parent and publication', () => {
  const t={id:'t',slug:first.slug,exam_type:'toeic_sw',total_questions:19,duration_minutes:80,sw_revision_id:'r',is_published:false};
  const r={id:'r',test_id:'t',revision:first.revision,manifest_sha256:first.manifestSha256,task_payload:first.taskPayload,manifest_payload:first.manifestPayload};
  const v={id:'r',independent_status:first.independentStatus,evidence:first.evidence,admin_status:'pending'};
  const media=JSON.parse(first.taskPayload).flatMap((section,s)=>section.flatMap((task,i)=>{
    const kind=['describe_picture','sentence_picture'].includes(task.task_type)?'image':s===0&&i>=4?'audio':null;
    return kind?[{revision_id:'r',test_id:'t',task_slug:task.slug,kind,ready:true,path:`sw/${t.slug}/${r.revision}/${r.manifest_sha256}/${task.slug}.${kind==='image'?'webp':'mp3'}`}]:[];
  }));
  const summarize=(parents=[t],revisions=[r],reviews=[v],questions=[],groups=[],assets=[])=>databaseSwSummary(parents,revisions,reviews,questions,groups,assets);
  assert.equal(summarize().tasks,19);
  assert.equal(summarize().adminPending,1);
  assert.equal(summarize([t],[r,{...r,id:'old'}]).historicalRevisions,1);
  assert.equal(summarize([{...t,is_published:true}]).sets,0);
  const published=(assets)=>summarize([{...t,is_published:true}],[r],[{...v,admin_status:'approved'}],[],[],assets);
  assert.equal(media.length,14);
  assert.equal(summarize().media[0].missing.length,14);
  assert.equal(published([]).published,0);
  assert.equal(published(media).published,1);
  assert.equal(published(media).mediaReady,1);
  assert.equal(published(media.slice(1)).published,0);
  assert.equal(published([...media,media[0]]).published,0);
  assert.equal(published([{...media[0],ready:false},...media.slice(1)]).published,0);
  assert.equal(published([{...media[0],path:media[0].path.replace(r.manifest_sha256,'old')},...media.slice(1)]).published,0);
  assert.equal(summarize([t],[r],[v],[{test_id:'t'}]).sets,0);
  assert.equal(summarize([t],[r],[v],[],[{test_id:'t'}]).sets,0);
  assert.equal(summarize([t],[{...r,manifest_sha256:'wrong'}]).sets,0);
  assert.equal(summarize([t],[r],[]).invalid.length,1);
  assert.ok(isNativeSwTask('qe-sw-001-s01'));
  assert.ok(isNativeSwTask('qe-sw-001-w08'));
  assert.ok(!isNativeSwTask('qe-speaking-001'));
});

