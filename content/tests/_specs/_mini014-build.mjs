import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { questionFingerprint, validateContent } from '../../../scripts/validate/validate-content.mjs';
import { blindPack } from '../../../scripts/qa/review-tests.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const slug = 'qe-mini-reading-014';
const specs = 'content/tests/_specs';
const inputs = ['listening', 'reading'].map(section => `${specs}/_mini014-${section}.txt`);
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const sha = p => createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const groups = [];
for (const file of inputs) {
  let group;
  for (const line of read(file).replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean)) {
    if (line.startsWith('@')) {
      const [part, topic] = line.slice(1).split('|');
      group = {part:Number(part), topic, questions:[]};
      groups.push(group);
    } else if (/^[EVGH]:/.test(line)) {
      group[line[0]] = line.slice(2).replaceAll('\\n', '\n');
    } else {
      const [n,prompt,vi,skill,diff,explanation,...raw] = line.split('|');
      const choices = raw.map(s => s.split('~'));
      assert(choices.every(c => c.length === 2 && c.every(Boolean)), `Malformed choices Q${n}`);
      assert.equal(choices.length, group.part === 2 ? 3 : 4);
      assert.equal(new Set(choices.map(c=>c[0])).size, choices.length);
      const bilingual = explanation.split(' / ');
      assert.equal(bilingual.length, 2, `Explanation Q${n}`);
      group.questions.push({number:Number(n),prompt,vi,skill,diff:Number(diff),explanation:`EN: ${bilingual[0]}\nVI: ${bilingual[1]}`,choices});
    }
  }
}
const flat = groups.flatMap(g=>g.questions);
assert.deepEqual(flat.map(q=>q.number), Array.from({length:100},(_,i)=>i+1));
const counts = Object.fromEntries(Array.from({length:7},(_,i)=>[i+1,groups.filter(g=>g.part===i+1).reduce((a,g)=>a+g.questions.length,0)]));
assert.deepEqual(Object.values(counts),[6,14,15,15,24,12,14]);
for(const [part,expected] of [[3,[3,3,3,3,3]],[4,[3,3,3,3,3]],[6,[4,4,4]],[7,[3,3,4,4]]]) assert.deepEqual(groups.filter(g=>g.part===part).map(g=>g.questions.length),expected);

let state = 141126;
function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32;}
function shuffle(a){const copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
const keys='ABCD';
const pool=arr=>shuffle(arr.flatMap(([k,n])=>Array(n).fill(k)));
let positions;
for(let i=0;i<10000;i++){
  const listening=pool([['A',8],['B',8],['C',8],['D',12]]), p2=pool([['A',4],['B',5],['C',5]]), reading=pool([['A',13],['B',12],['C',13],['D',12]]);
  positions=[...listening.slice(0,6),...p2,...listening.slice(6),...reading];
  if(!/(.)\1\1\1/.test(positions.join(''))) break;
}
assert(!/(.)\1\1\1/.test(positions.join('')));
const instructions=['','Choose the statement that best describes the photograph.','Choose the best response.','Listen to the conversation and answer the questions.','Listen to the talk and answer the questions.','Choose the best word or phrase to complete the sentence.','Choose the best answer to complete the text.','Read the text and answer the questions.'];
const outputGroups=groups.map(g=>{
  const result={part:g.part,section:g.part<=4?'listening':'reading',instructions:instructions[g.part],passage:null,passage_vi:null,transcript:null,transcript_vi:null,image_description:null,source:'original',questions:[]};
  for(const q of g.questions){
    const answer=positions[q.number-1], distractors=shuffle(q.choices.slice(1));
    const ordered=[...keys.slice(0,q.choices.length)].map(k=>k===answer?q.choices[0]:distractors.shift());
    result.questions.push({number:q.number,part:g.part,question_type:'mcq',question_text:g.part<=2?null:q.prompt,options:ordered.map((c,i)=>({key:keys[i],text:c[0]})),correct_answer:answer,translation:[q.vi,...ordered.map((c,i)=>`(${keys[i]}) ${c[1]}`)].join('\n'),explanation:q.explanation,difficulty:q.diff,tags:[q.skill],skill_tags:[q.skill],source:'original',independent_review:'pending'});
    if(g.part<=2){
      const lines=ordered.map((c,i)=>`(${keys[i]}) ${c[0]}`), vi=ordered.map((c,i)=>`(${keys[i]}) ${c[1]}`);
      result.transcript=(g.part===2?`Q: ${q.prompt}\n`:'')+lines.join('\n');
      result.transcript_vi=(g.part===2?`Q: ${q.vi}\n`:'')+vi.join('\n');
      if(g.part===1){result.image_description=g.E;result.image_prompt=`Realistic documentary photograph, ${g.E} No logos, no readable text.`;}
    }
  }
  if(g.part===3||g.part===4){
    result.transcript=g.part===4?`N: ${g.E}`:g.E;
    result.transcript_vi=g.part===4?`N: ${g.V}`:g.V;
    if(g.G){result.passage=g.G;result.passage_vi=g.H;}
  }
  if(g.part>=6){result.passage=g.E;result.passage_vi=g.V;}
  return result;
});
const base={slug,title:'TOEIC Mini 14 - Workplace Services and Everyday Commerce',collection:'QEnglishIT Original TOEIC Mini',exam_type:'toeic_mini',level:'600',cefr:'B1',difficulty:2,duration_minutes:60,total_questions:100,source:'original',is_published:false,independent_review:'pending',admin_sample_review:'pending',publication_ready:false,tags:['toeic','mini','listening','reading'],sections:[{key:'listening',title:'Listening',parts:[1,2,3,4],count:50,minutes:25},{key:'reading',title:'Reading',parts:[5,6,7],count:50,minutes:35}]};
const test={...base,groups:outputGroups};
const blind=blindPack(test);
const cp=`content/tests/toeic_mini/${slug}.json`, sp=`${specs}/${slug}.json`, bp=`content/_reviews/${slug}.blind.json`, mp=`${specs}/${slug}.manifest.json`;
const revise=process.argv.includes('--revise');
const outputs=[cp,sp,bp,mp];
const reviewPaths=[`content/_reviews/${slug}.blind-answers.json`,`content/_reviews/${slug}.blind-review-report.json`];
const prior=new Map();
const hashBytes=data=>createHash('sha256').update(data).digest('hex');
for(const p of outputs){
  if(revise)prior.set(p,fs.readFileSync(path.join(root,p)));
  else assert(!fs.existsSync(path.join(root,p)),`Refusing to overwrite ${p}`);
}
if(revise){
  const oldManifest=JSON.parse(prior.get(mp));
  assert.equal(oldManifest.revision,'8afd71ccc294f73cff93e15bdd78fca0161d7f4663590abb5f590542cdefb030');
  for(const p of [cp,sp,bp])assert.equal(hashBytes(prior.get(p)),oldManifest.sha256[p]);
  assert.equal(JSON.parse(prior.get(bp)).revision,oldManifest.revision);
  const oldQuestions=JSON.parse(prior.get(cp)).groups.flatMap(g=>g.questions);
  const newQuestions=outputGroups.flatMap(g=>g.questions);
  const identity=q=>[q.number,q.correct_answer,q.options.find(o=>o.key===q.correct_answer).text];
  assert.deepEqual(newQuestions.map(identity),oldQuestions.map(identity).map(([n,k,t])=>[n,k,n===24?'The shop will be unattended before eleven.':t]));
  const edited=new Set([24,33,67,100]);
  assert.deepEqual(newQuestions.filter(q=>!edited.has(q.number)),oldQuestions.filter(q=>!edited.has(q.number)));
  for(const p of reviewPaths){
    prior.set(p,fs.readFileSync(path.join(root,p)));
    const review=JSON.parse(prior.get(p));
    assert.equal(review.revision,oldManifest.revision);
    assert.equal(review.blind_sha256,oldManifest.sha256[bp]);
  }
}
const candidate=new Map(outputGroups.flatMap(g=>g.questions).map(q=>[questionFingerprint(q),q.number]));
assert.equal(candidate.size,100);
let scanned=0, scannedFiles=0;
const collisions=[];
function visit(value,file){
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){for(const item of value)visit(item,file);return;}
  if(Array.isArray(value.options)&&Object.hasOwn(value,'question_text')&&Object.hasOwn(value,'correct_answer')){
    scanned++;const n=candidate.get(questionFingerprint(value));if(n)collisions.push({number:n,file,other:value.number});
  }
  for(const item of Object.values(value))visit(item,file);
}
function scan(dir){
  for(const e of fs.readdirSync(dir,{withFileTypes:true})){
    const p=path.join(dir,e.name);
    if(e.name.startsWith('_')||e.name==='raw'||e.isSymbolicLink())continue;
    if(e.isDirectory())scan(p);
    else if(e.name.endsWith('.json')&&p!==path.join(root,cp)){scannedFiles++;visit(JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),path.relative(root,p));}
  }
}
scan(path.join(root,'content'));assert.deepEqual(collisions,[]);

const singles=shuffle(['en-US','en-GB','en-AU','en-CA'].flatMap((accent,i)=>Array([6,6,4,4][i]).fill(accent)));
const triples=shuffle(['en-US','en-GB','en-AU','en-CA'].flatMap((accent,i)=>Array([4,2,2,2][i]).fill(accent)));
const accents={'en-US':0,'en-GB':0,'en-AU':0,'en-CA':0};
const specGroups=groups.map(g=>{
  const item={part:g.part,section:g.part<=4?'listening':'reading',context:g.part===1?g.E:g.topic,first_question:g.questions[0].number,last_question:g.questions.at(-1).number,question_count:g.questions.length};
  if(g.part<=4){
    const accent=g.part<=2?singles.shift():triples.shift();
    accents[accent]+=g.questions.length;
    const speakers=g.part===3?[...new Set([...g.E.matchAll(/(?:^|\n)([A-Z][0-9]?): /g)].map(m=>m[1]))]:g.part===2?['Q','A']:['N'];
    item.planned_primary_accent=accent;
    item.planned_speaker_accents=Object.fromEntries(speakers.map(s=>[s,accent]));
  }
  return item;
});
assert.deepEqual(Object.values(accents),[18,12,10,10]);
const accentPercent=Object.fromEntries(Object.entries(accents).map(([k,v])=>[k,v*2]));
const spec={slug,title:base.title,exam_type:base.exam_type,level:base.level,difficulty:base.difficulty,source:'original',is_published:false,total_questions:100,duration_minutes:60,planned_part_counts:counts,answer_distribution:{positions:positions.join('')},planned_accent_basis:'50 listening questions weighted by group question count; audio realization pending.',planned_accent_percent:accentPercent,groups:specGroups,content_path:cp,sections:base.sections,originality:{authorship:'Original QEnglishIT exam content; fictional scenarios and original bilingual translations.',external_sources_used:false,authoring_inputs:inputs.map(p=>({path:p,sha256:sha(p)}))}};
const written=[];
function write(p,data){fs.writeFileSync(path.join(root,p),JSON.stringify(data,null,2)+'\n','utf8');written.push(p);}
try{
  write(cp,test);
  const validation=await validateContent(path.join(root,cp),{strict:true});
  assert.equal(validation.errors.length,0,JSON.stringify(validation.errors));
  write(sp,spec);write(bp,blind);
  const dist=qs=>Object.fromEntries([...keys].map(k=>[k,qs.filter(x=>x===k).length]));
  const manifest={slug,revision:blind.revision,exam_type:base.exam_type,source:'original',total_questions:100,part_counts:counts,answer_distribution:{listening:dist(positions.slice(0,50)),reading:dist(positions.slice(50)),total:dist(positions)},maximum_answer_run:Math.max(...positions.join('').match(/(.)\1*/g).map(x=>x.length)),photo_scenes:6,graphic_linked_questions:groups.flatMap(g=>g.questions).filter(q=>q.number===25||q.number===46).length,graphic_linked_groups:groups.filter(g=>g.G).map(g=>g.questions[0].number),planned_accents:accentPercent,content_path:cp,spec:sp,blind_pack:bp,independent_review:'pending',admin_sample_review:'pending',media:'Bilingual transcripts, photo scene prompts and graphic data; rendered media pending',published:false,database_seeded:false,validation:{strict:true,errors:validation.errors.length,warnings:validation.warnings.map(w=>w.code)},local_fingerprints:{unique_target_questions:candidate.size,other_question_objects_scanned:scanned,other_files_scanned:scannedFiles,collisions:collisions.length,scope:'Active local content JSON excluding underscore and raw paths; question objects with options, question_text and correct_answer'},sha256:Object.fromEntries([cp,sp,bp,...inputs].map(p=>[p,sha(p)]))};
  if(revise){
    const oldManifest=JSON.parse(prior.get(mp));
    const oldSpec=JSON.parse(prior.get(sp));
    assert.deepEqual(manifest.answer_distribution,oldManifest.answer_distribution);
    assert.deepEqual(manifest.part_counts,oldManifest.part_counts);
    assert.deepEqual(manifest.planned_accents,oldManifest.planned_accents);
    assert.deepEqual(spec.answer_distribution,oldSpec.answer_distribution);
    assert.equal(manifest.maximum_answer_run,oldManifest.maximum_answer_run);
    assert.notEqual(manifest.revision,oldManifest.revision);
    manifest.previous_revision=oldManifest.revision;
    manifest.review_archive=[];
    for(const p of [bp,...reviewPaths]){
      const archive=p.replace('.json',`.${oldManifest.revision}.json`);
      fs.writeFileSync(path.join(root,archive),prior.get(p),{flag:'wx'});
      written.push(archive);
      manifest.review_archive.push({path:archive,sha256:hashBytes(prior.get(p))});
    }
  }
  write(mp,manifest);
  if(revise)for(const p of reviewPaths)fs.unlinkSync(path.join(root,p));
  console.log(JSON.stringify(manifest,null,2));
}catch(e){
  for(const p of written){
    if(prior.has(p))fs.writeFileSync(path.join(root,p),prior.get(p));
    else fs.unlinkSync(path.join(root,p));
  }
  for(const p of reviewPaths)if(prior.has(p)&&!fs.existsSync(path.join(root,p)))fs.writeFileSync(path.join(root,p),prior.get(p));
  throw e;
}
