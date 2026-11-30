import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { questionFingerprint, validateContent } from '../../../scripts/validate/validate-content.mjs';
import { blindPack } from '../../../scripts/qa/review-tests.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const slug = 'qe-full-030';
const specs = 'content/tests/_specs';
const files = ['p12','p3','p4','p5','p6','p7a','p7b'].map(s => `${specs}/_full030-${s}.txt`);
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const sha = data => createHash('sha256').update(data).digest('hex');
const json = data => JSON.stringify(data,null,2)+'\n';
const decode = s => s.replaceAll('\\n','\n');
const groups = [];
for (const file of files) {
  let group;
  for (const line of read(file).split(/\r?\n/).filter(Boolean)) {
    if (line.startsWith('@')) {
      const [part,topic] = line.slice(1).split('|');
      group = {part:Number(part),topic,questions:[]}; groups.push(group);
    } else if (/^[EVGH]:/.test(line)) {
      group[line[0]] = decode(line.slice(2));
    } else {
      const [n,prompt,vi,skill,diff,explanation,...raw] = line.split('|');
      const choices = raw.map(s => s.split('~'));
      assert(choices.every(c => c.length===2 && c.every(Boolean)), `Malformed choices ${file} Q${n}`);
      assert.equal(choices.length,group.part===2?3:4, `Choice count Q${n}`);
      assert.equal(new Set(choices.map(c=>c[0])).size,choices.length, `Repeated choices Q${n}`);
      group.questions.push({number:Number(n),prompt,vi,skill,diff:Number(diff),explanation,choices});
    }
  }
}
const flat = groups.flatMap(g=>g.questions);
assert.deepEqual(flat.map(q=>q.number),Array.from({length:200},(_,i)=>i+1));
const counts = Object.fromEntries(Array.from({length:7},(_,i)=>[i+1,groups.filter(g=>g.part===i+1).reduce((a,g)=>a+g.questions.length,0)]));
assert.deepEqual(Object.values(counts),[6,25,39,30,30,16,54]);
assert.deepEqual(groups.filter(g=>g.part===7).map(g=>g.questions.length),[2,2,3,3,3,3,3,3,3,4,5,5,5,5,5]);
const grammar = Object.fromEntries([...new Set(groups.filter(g=>g.part===5).map(g=>g.questions[0].skill))].map(k=>[k,groups.filter(g=>g.part===5&&g.questions[0].skill===k).length]));
assert.deepEqual(grammar,{'word-form':8,'tense-verb':5,preposition:4,conjunction:4,pronoun:2,'relative-clause':2,vocabulary:5});
assert.equal(groups.filter(g=>g.part===3&&g.G).length,3); assert.equal(groups.filter(g=>g.part===4&&g.G).length,2);
let state=301126;
function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32;}
function shuffle(a){const copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
const keys='ABCD';
const pool=(arr)=>shuffle(arr.flatMap(([k,n])=>Array(n).fill(k)));
let positions;
for(let i=0;i<10000;i++){
  const listening=pool([['A',19],['B',19],['C',19],['D',18]]), p2=pool([['A',8],['B',8],['C',9]]), reading=pool([...keys].map(k=>[k,25]));
  positions=[...listening.slice(0,6),...p2,...listening.slice(6),...reading];
  if(!/(.)\1\1\1/.test(positions.join('')))break;
}
assert(!/(.)\1\1\1/.test(positions.join('')));
const instructions=['','Choose the statement that best describes the photograph.','Choose the best response.','Listen to the conversation and answer the questions.','Listen to the talk and answer the questions.','Choose the best word or phrase to complete the sentence.','Choose the best answer to complete the text.','Read the text and answer the questions.'];
const outputGroups=groups.map(g=>{
  const result={part:g.part,section:g.part<=4?'listening':'reading',instructions:instructions[g.part],source:'original',questions:[]};
  for(const q of g.questions){
    const answer=positions[q.number-1], distractors=shuffle(q.choices.slice(1));
    const ordered=[...keys.slice(0,q.choices.length)].map(k=>k===answer?q.choices[0]:distractors.shift());
    const item={number:q.number,question_type:'mcq',question_text:g.part<=2?null:q.prompt,options:ordered.map((c,i)=>({key:keys[i],text:c[0]})),correct_answer:answer,explanation:q.explanation,translation:[q.vi,...ordered.map((c,i)=>`(${keys[i]}) ${c[1]}`)].join('\n'),difficulty:q.diff,source:'original',tags:[q.skill],skill_tags:[q.skill]};
    item.fingerprint=questionFingerprint(item);result.questions.push(item);
    if(g.part<=2){
      const lines=ordered.map((c,i)=>`(${keys[i]}) ${c[0]}`), vi=ordered.map((c,i)=>`(${keys[i]}) ${c[1]}`);
      result.transcript=(g.part===2?`Q: ${q.prompt}\n`:'')+lines.join('\n');
      result.transcript_vi=(g.part===2?`Q: ${q.vi}\n`:'')+vi.join('\n');
      if(g.part===1){result.image_description=g.E;result.image_prompt=`Realistic photograph: ${g.E} No visible lettering.`;item.translation=g.V+'\n'+item.translation;}
    }
  }
  if(g.part===3||g.part===4){result.transcript=g.part===4?`N: ${g.E}`:g.E;result.transcript_vi=g.part===4?`N: ${g.V}`:g.V;if(g.G){result.passage=g.G;result.passage_vi=g.H;}}
  if(g.part<=4)result.audio_duration_seconds=null;
  if(g.part>=6){result.passage=g.E;result.passage_vi=g.V;}
  return result;
});
const mean=flat.reduce((s,q)=>s+q.diff,0)/200;
const base={slug,title:'TOEIC Full Test 30 – Mục tiêu 750',collection:'QEnglishIT 2027',exam_type:'toeic_full',level:'750',difficulty:Math.round(mean),cefr:'B2',duration_minutes:120,total_questions:200,source:'original',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['toeic','full','workplace','services'],sections:[{key:'listening',title:'Listening',parts:[1,2,3,4],count:100,minutes:45},{key:'reading',title:'Reading',parts:[5,6,7],count:100,minutes:75}]};
const listening={...base,groups:outputGroups.filter(g=>g.part<=4)},reading={...base,groups:outputGroups.filter(g=>g.part>=5)};
const merged={...base,groups:outputGroups},blind=blindPack(merged);
const lp=`content/tests/toeic_full/${slug}-listening.json`,rp=`content/tests/toeic_full/${slug}-reading.json`,bp=`content/_reviews/${slug}.blind.json`,mp=`${specs}/${slug}.manifest.json`;
const revise=process.argv.includes('--revise');
const outputs=[lp,rp,bp,mp];
const reviewPaths=[`content/_reviews/${slug}.blind-answers.json`,`content/_reviews/${slug}.blind-review-report.json`];
const prior=new Map();
for(const p of outputs){
  if(revise)prior.set(p,read(p));
  else assert(!fs.existsSync(path.join(root,p)),`Refusing to overwrite ${p}`);
}
if(revise){
  const oldManifest=JSON.parse(prior.get(mp));
  assert.equal(oldManifest.revision,'d941ddcadb09960fd4376764f0b1a18328469d9b4cd79c7fa88d62afb4c11a13');
  assert.equal(JSON.parse(prior.get(bp)).revision,oldManifest.revision);
  assert.equal(sha(prior.get(bp)),oldManifest.blind_pack_sha256);
  for(const shard of oldManifest.shards)assert.equal(sha(prior.get(shard.path)),shard.sha256);
  const oldQuestions=[lp,rp].flatMap(p=>JSON.parse(prior.get(p)).groups.flatMap(g=>g.questions));
  const newQuestions=outputGroups.flatMap(g=>g.questions);
  const answerIdentity=q=>[q.number,q.correct_answer,q.options.find(o=>o.key===q.correct_answer).text];
  assert.deepEqual(newQuestions.map(answerIdentity),oldQuestions.map(answerIdentity).map(([n,k,t])=>[n,k,n===193?"A boatbuilder's name was corrected.":t]));
  for(const p of reviewPaths){
    prior.set(p,read(p));
    const review=JSON.parse(prior.get(p));
    assert.equal(review.revision,oldManifest.revision);
    assert.equal(review.blind_sha256,oldManifest.blind_pack_sha256);
  }
}
const candidate=new Map(outputGroups.flatMap(g=>g.questions).map(q=>[q.fingerprint,q.number]));assert.equal(candidate.size,200);
let scanned=0;const collisions=[];
function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory()){if(!e.name.startsWith('_'))scan(p);}else if(e.name.endsWith('.json')&&![lp,rp].some(shard=>path.join(root,shard)===p)){const t=JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));for(const g of t.groups??[])for(const q of g.questions??[]){scanned++;const n=candidate.get(questionFingerprint(q));if(n)collisions.push({number:n,file:path.relative(root,p),other:q.number});}}}}
scan(path.join(root,'content/tests'));assert.deepEqual(collisions,[]);
const written=[];
function write(p,data){fs.writeFileSync(path.join(root,p),json(data),'utf8');written.push(p);}
try{
  write(lp,listening);write(rp,reading);
  const validation=await validateContent([path.join(root,lp),path.join(root,rp)],{strict:true});assert.equal(validation.errors.length,0,JSON.stringify(validation.errors));
  write(bp,blind);
  const dist=qs=>Object.fromEntries([...new Set(qs)].sort().map(k=>[k,qs.filter(x=>x===k).length]));
  const manifest={slug,exam_type:base.exam_type,level:base.level,difficulty:base.difficulty,cefr:base.cefr,source:'original',originality:{external_sources_used:false,source_registry:'content/sources/sources.json#original',authoring_inputs:files.map(p=>({path:p,sha256:sha(read(p))}))},total_questions:200,part_counts:counts,part_5_grammar:grammar,answer_distribution:{listening:dist(positions.slice(0,100)),reading:dist(positions.slice(100)),three_option:dist(positions.slice(6,31)),four_option:dist([...positions.slice(0,6),...positions.slice(31)])},maximum_answer_run:Math.max(...positions.join('').match(/(.)\1*/g).map(x=>x.length)),difficulty_mean:mean,group_topics:groups.map(g=>({part:g.part,topic:g.topic,first_question:g.questions[0].number})),graphic_linked_groups:groups.filter(g=>g.G).map(g=>g.questions[0].number),photo_scenes:groups.filter(g=>g.part===1).map(g=>g.E),planned_accents:{us:35,uk:25,au:20,ca:20,status:'production target; unrecorded'},shards:[lp,rp].map(p=>({path:p,sha256:sha(read(p))})),blind_pack:bp,blind_pack_sha256:sha(read(bp)),revision:blind.revision,validation,local_fingerprints:{scanned,collisions},independent_review:'pending',admin_sample_review:'pending',media:{audio:'pending',images:'pending',graphics:'text tables included'},published:false,database_seeded:false};
  if(revise){
    const oldManifest=JSON.parse(prior.get(mp));
    assert.deepEqual(manifest.answer_distribution,oldManifest.answer_distribution);
    assert.deepEqual(manifest.part_counts,oldManifest.part_counts);
    assert.equal(manifest.maximum_answer_run,oldManifest.maximum_answer_run);
    assert.notEqual(manifest.revision,oldManifest.revision);
    manifest.previous_revision=oldManifest.revision;
    manifest.review_archive=[];
    for(const p of [bp,...reviewPaths]){
      const archive=p.replace('.json',`.${oldManifest.revision}.json`);
      fs.writeFileSync(path.join(root,archive),prior.get(p),{encoding:'utf8',flag:'wx'});
      written.push(archive);
      manifest.review_archive.push({path:archive,sha256:sha(prior.get(p))});
    }
  }
  write(mp,manifest);
  if(revise)for(const p of reviewPaths)fs.unlinkSync(path.join(root,p));
  console.log(JSON.stringify(manifest,null,2));
}catch(e){
  for(const p of written){
    if(prior.has(p))fs.writeFileSync(path.join(root,p),prior.get(p),'utf8');
    else fs.unlinkSync(path.join(root,p));
  }
  for(const p of reviewPaths)if(prior.has(p)&&!fs.existsSync(path.join(root,p)))fs.writeFileSync(path.join(root,p),prior.get(p),'utf8');
  throw e;
}
