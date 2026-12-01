import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {questionFingerprint,validateContent} from '../../../scripts/validate/validate-content.mjs';
import {blindPack} from '../../../scripts/qa/review-tests.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../..');
const slug='qe-vstep-008', specs='content/tests/_specs';
const inputs=['listening1','listening2','reading1','reading2'].map(s=>`${specs}/_vstep008-${s}.txt`);
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const sha=p=>createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const groups=[];
for(const file of inputs){
  let g;
  for(const line of read(file).replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean)){
    if(line.startsWith('@')){
      const [part,topic]=line.slice(1).split('|');g={part:Number(part),topic,questions:[]};groups.push(g);
    }else if(/^[EV]:/.test(line)){
      g[line[0]]=line.slice(2).replaceAll('\\n','\n');
    }else{
      const [n,prompt,vi,skill,diff,explanation,...raw]=line.split('|');
      const choices=raw.map(s=>s.split('~'));
      assert(choices.length===4&&choices.every(c=>c.length===2&&c.every(Boolean)),`Malformed choices Q${n}`);
      assert.equal(new Set(choices.map(c=>c[0])).size,4);
      const bilingual=explanation.split(' / ');assert.equal(bilingual.length,2,`Explanation Q${n}`);
      g.questions.push({number:Number(n),prompt,vi,skill,diff:Number(diff),explanation:bilingual.join('\n'),choices});
    }
  }
}
const all=groups.flatMap(g=>g.questions);
assert.deepEqual(all.map(q=>q.number),Array.from({length:75},(_,i)=>i+1));
const counts=Object.fromEntries([1,2,3,4].map(p=>[p,groups.filter(g=>g.part===p).reduce((a,g)=>a+g.questions.length,0)]));
assert.deepEqual(Object.values(counts),[8,12,15,40]);
for(const [part,shape] of [[1,Array(8).fill(1)],[2,Array(3).fill(4)],[3,Array(3).fill(5)],[4,Array(4).fill(10)]])assert.deepEqual(groups.filter(g=>g.part===part).map(g=>g.questions.length),shape);
const words=s=>s.replace(/(?:^|\n)[A-Z][0-9]?: /g,' ').trim().split(/\s+/).length;
for(const g of groups){assert(g.E&&g.V);if(g.part===4){assert(words(g.E)>=350);assert.equal(g.E.split('\n\n').length,g.V.split('\n\n').length);}}
let state=81126;
function random(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2**32;}
function shuffle(a){const copy=[...a];for(let i=copy.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}return copy;}
const keys='ABCD';const pool=arr=>shuffle(arr.flatMap(([k,n])=>Array(n).fill(k)));
let positions;
for(let i=0;i<10000;i++){
  positions=[...pool([['A',9],['B',9],['C',9],['D',8]]),...pool([...keys].map(k=>[k,10]))];
  if(!/(.)\1\1\1/.test(positions.join('')))break;
}
assert(!/(.)\1\1\1/.test(positions.join('')));
const instructions=['','Listen to each short recording and choose the best answer.','Listen to each conversation and choose the best answer for each question.','Listen to each talk and choose the best answer for each question.','Read the passage and choose the best answer for each question.'];
const outputGroups=groups.map(g=>({part:g.part,section:g.part===4?'reading':'listening',instructions:instructions[g.part],passage:g.part===4?g.E:null,passage_vi:g.part===4?g.V:null,transcript:g.part===4?null:g.E,transcript_vi:g.part===4?null:g.V,image_description:null,audio_duration_seconds:null,source:'original',questions:g.questions.map(q=>{
  const answer=positions[q.number-1], distractors=shuffle(q.choices.slice(1));
  const ordered=[...keys].map(k=>k===answer?q.choices[0]:distractors.shift());
  const item={number:q.number,question_type:'mcq',question_text:q.prompt,options:ordered.map((c,i)=>({key:keys[i],text:c[0]})),correct_answer:answer,explanation:q.explanation,translation:[q.vi,...ordered.map((c,i)=>`(${keys[i]}) ${c[1]}`)].join('\n'),difficulty:q.diff,tags:[q.skill],skill_tags:[q.skill],source:'original'};
  item.fingerprint=questionFingerprint(item);return item;
})}));
const base={slug,title:'Đề luyện VSTEP 08 – Bậc 3–5',collection:'QEnglishIT Original VSTEP Practice',exam_type:'vstep',level:'B1-C1',cefr:'B2',difficulty:4,duration_minutes:100,total_questions:75,source:'original',status:'draft',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['VSTEP','listening','reading'],sections:[{key:'listening',title:'Listening',parts:[1,2,3],count:35,minutes:40},{key:'reading',title:'Reading',parts:[4],count:40,minutes:60}]};
const test={...base,groups:outputGroups}, blind=blindPack(test);
const cp=`content/tests/vstep/${slug}.json`,sp=`${specs}/${slug}.json`,bp=`content/_reviews/${slug}.blind.json`,mp=`${specs}/${slug}.manifest.json`;
for(const p of [cp,sp,bp,mp])assert(!fs.existsSync(path.join(root,p)),`Refusing to overwrite ${p}`);
const candidate=new Map(outputGroups.flatMap(g=>g.questions).map(q=>[q.fingerprint,q.number]));assert.equal(candidate.size,75);
let scanned=0,scannedFiles=0;const collisions=[];
function visit(value,file){
  if(!value||typeof value!=='object')return;
  if(Array.isArray(value)){for(const item of value)visit(item,file);return;}
  if(Array.isArray(value.options)&&Object.hasOwn(value,'question_text')&&Object.hasOwn(value,'correct_answer')){
    scanned++;const n=candidate.get(questionFingerprint(value));if(n)collisions.push({number:n,file,other:value.number});
  }
  for(const item of Object.values(value))visit(item,file);
}
function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){
  const p=path.join(dir,e.name);if(e.name.startsWith('_')||e.name==='raw'||e.isSymbolicLink())continue;
  if(e.isDirectory())scan(p);else if(e.name.endsWith('.json')){scannedFiles++;visit(JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),path.relative(root,p));}
}}
scan(path.join(root,'content'));assert.deepEqual(collisions,[]);
const dist=qs=>Object.fromEntries([...keys].map(k=>[k,qs.filter(x=>x===k).length]));
const provenance='AI-assisted original fictional practice material authored for QEnglishIT; no external exam items or source passages copied. Source registry key: original.';
const spec={slug,exam_type:base.exam_type,source:'original',provenance,status:'draft',level:base.level,difficulty:base.difficulty,duration_minutes:100,sections:base.sections,question_types:{mcq:75},answer_distribution_target:{A:19,B:19,C:19,D:18},answer_distribution:dist(positions),skills:[...new Set(all.map(q=>q.skill))],difficulty_plan:'B1 short recordings and first passage; B2 dialogues and intermediate reading; B2-C1 talks and final passages with inference and author-purpose tasks.',media:{listening:'Original English and Vietnamese scripts. Audio recordings and measured durations pending.',reading:'Original paragraph-aligned bilingual passages.'},groups:groups.map(g=>({part:g.part,topic:g.topic,range:[g.questions[0].number,g.questions.at(-1).number],format:['','Short recording','Conversation','Talk','Reading passage'][g.part],english_word_count:words(g.E)})),review:{revision:blind.revision,independent_review:'pending',admin_sample_review:'pending',publication_ready:false}};
const written=[];
function write(p,data){fs.writeFileSync(path.join(root,p),JSON.stringify(data,null,2)+'\n','utf8');written.push(p);}
try{
  write(cp,test);
  const validation=await validateContent(path.join(root,cp),{strict:true});assert.equal(validation.errors.length,0,JSON.stringify(validation.errors));
  write(bp,blind);spec.review.exam_sha256=sha(cp);spec.review.blind_sha256=sha(bp);write(sp,spec);
  const manifest={slug,revision:blind.revision,exam_type:base.exam_type,source:'original',provenance,total_questions:75,part_counts:counts,answer_distribution:{listening:dist(positions.slice(0,35)),reading:dist(positions.slice(35)),total:dist(positions)},maximum_answer_run:Math.max(...positions.join('').match(/(.)\1*/g).map(x=>x.length)),english_words:{listening:groups.filter(g=>g.part<4).reduce((n,g)=>n+words(g.E),0),reading:groups.filter(g=>g.part===4).map(g=>words(g.E))},content_path:cp,spec:sp,blind_pack:bp,independent_review:'pending',admin_sample_review:'pending',publication_ready:false,published:false,database_seeded:false,media:spec.media,validation:{strict:true,errors:validation.errors.length,warnings:validation.warnings.map(w=>w.code)},local_fingerprints:{unique_target_questions:candidate.size,other_question_objects_scanned:scanned,other_files_scanned:scannedFiles,collisions:collisions.length,scope:'Active local content JSON excluding underscore and raw paths; question objects with options, question_text and correct_answer'},sha256:Object.fromEntries([cp,sp,bp,...inputs].map(p=>[p,sha(p)]))};
  write(mp,manifest);console.log(JSON.stringify(manifest,null,2));
}catch(e){for(const p of written)fs.unlinkSync(path.join(root,p));throw e;}
