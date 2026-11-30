import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { discoverContent } from '../../../scripts/qa/report.mjs';
import { questionFingerprint, validateContent } from '../../../scripts/validate/validate-content.mjs';
import { blindPack } from '../../../scripts/qa/review-tests.mjs';

const slug='qe-listening-008', base='content/tests/_specs/';
const path='content/tests/toeic_listening/'+slug+'.json';
const specPath=base+slug+'.json', blindPath='content/_reviews/'+slug+'.blind.json';
const inputs=['p1-p2','p3','p4'].map(x=>base+'_listening008-'+x+'.txt');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const write=(p,d)=>{const serialized=JSON.stringify(d,null,2)+'\n';if(fs.existsSync(p)){assert(fs.readFileSync(p,'utf8')===serialized,'Existing output differs: '+p);return;}fs.writeFileSync(p,serialized,{flag:'wx',encoding:'utf8'});};
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const norm=s=>String(s??'').normalize('NFC').toLowerCase().replace(/\p{P}/gu,'').replace(/\s+/gu,' ').trim();
const pair=s=>{const x=s.split('~');assert.equal(x.length,2,s);assert(x.every(Boolean),s);return x;};
const parts=[];let part,g;
for(const input of inputs)for(const line of fs.readFileSync(input,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim())){
  if(line.startsWith('@')){part=Number(line.slice(1));parts[part]=[];g=null;continue;}
  if(line.startsWith('# ')){g={items:[]};parts[part].push(g);if(part===1)g.scene=line.slice(2);else [g.en,g.vi]=pair(line.slice(2)).map(x=>x.split(' / ').join('\n'));continue;}
  if(line.startsWith('! ')){assert(g);g.graph=pair(line.slice(2));continue;}
  const a=line.split('|'), count=part===2?3:4;
  assert([count+2,count+3].includes(a.length),line);
  const stem=pair(a[0]),opts=a.slice(1,count+1).map(pair),ex=a[count+1],tag=a[count+2]??(part===1?'photo-description':'question-response');
  if(part===2){g={prompt:stem,items:[]};parts[part].push(g);}
  assert(g&&ex,line);g.items.push({stem,opts,ex,tag});
}
const expected={1:6,2:25,3:39,4:30};
for(const [p,c] of Object.entries(expected)){assert.equal(parts[p].reduce((a,g)=>a+g.items.length,0),c);for(const g of parts[p]){assert.equal(g.items.length,+p<=2?1:3);if(+p>=3)assert(g.en&&g.vi);}}
let state=82419;
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=Math.floor(state/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let pos;
do{const three=shuffle([...'AAAAAAAABBBBBBBBCCCCCCCCC']),four=shuffle([...'A'.repeat(19)+'B'.repeat(19)+'C'.repeat(19)+'D'.repeat(18)]);pos=[...four.slice(0,6),...three,...four.slice(6)];}while(/(.)\1{3}/.test(pos.join('')));
const locales=['en-US','en-GB','en-AU','en-CA'],accents=ns=>shuffle(ns.flatMap((n,i)=>Array(n).fill(locales[i])));
const single=accents([11,7,5,8]),triple=accents([8,6,5,4]);
function table(value,vi){const [title,...lines]=value.split(' / '),rows=lines.map(x=>x.split(' — '));const width=rows[0].length;assert(rows.every(r=>r.length===width));const header=width===4?rows.shift():/schedule|lịch ban đầu/i.test(title)?(vi?['Giờ','Hoạt động']:['Time','Activity']):(vi?['Nhóm','Giờ họp']:['Group','Meeting time']);const row=r=>'| '+r.join(' | ')+' |';return [title,'',row(header),row(header.map(()=> '---')),...rows.map(row)].join('\n');}
let n=0;const specs=[],counts={},difficultyCounts={};
const instructions={1:'Choose the statement that best describes the photograph.',2:'Choose the best response.',3:'Listen and answer the three questions.',4:'Listen and answer the three questions.'};
const groups=parts.flatMap((gs,p)=>gs.map(g=>{
  const first=n+1;
  const qs=g.items.map(q=>{
    const key=pos[n++],opts=shuffle(q.opts.slice(1));opts.splice(key.charCodeAt(0)-65,0,q.opts[0]);
    const options=opts.map(([text],i)=>({key:'ABCD'[i],text}));
    const difficulty=p===1?2:['inference','graphic'].includes(q.tag)?4:3;
    difficultyCounts[difficulty]=(difficultyCounts[difficulty]??0)+1;
    const item={number:n,question_type:'mcq',question_text:p<=2?null:q.stem[0],options,correct_answer:key,explanation:q.ex,translation:[q.stem[1],...opts.map(([,vi],i)=>'('+'ABCD'[i]+') '+vi)].join('\n'),difficulty,tags:[q.tag],skill_tags:[q.tag],source:'original'};
    item.fingerprint=questionFingerprint(item);return item;
  });
  const out={part:p,section:'listening',instructions:instructions[p],source:'original',audio_duration_seconds:null};
  if(p<=2){out.transcript=(g.prompt?'Q: '+g.prompt[0]+'\n':'')+qs[0].options.map(o=>'('+o.key+') '+o.text).join('\n');out.transcript_vi=(g.prompt?'Q: '+g.prompt[1]+'\n':'')+qs[0].translation.split('\n').slice(1).join('\n');if(g.scene){out.image_description=g.scene;out.image_prompt='Realistic documentary photograph. '+g.scene+' No logos or identifiable public figures.';}}
  else{out.transcript=g.en;out.transcript_vi=g.vi;if(g.graph){out.passage=table(g.graph[0],false);out.passage_vi=table(g.graph[1],true);}}
  out.questions=qs;
  const primary=p<=2?single.pop():triple.pop(),speakers={};counts[primary]=(counts[primary]??0)+qs.length;
  const labels=p===1?['N']:p===2?['Q','R']:[...new Set([...out.transcript.matchAll(/^(M\d*|W\d*|N):/gm)].map(m=>m[1]))];
  labels.forEach((label,i)=>speakers[label]=locales[(locales.indexOf(primary)+i)%locales.length]);
  specs.push({part:p,context:(g.scene??g.prompt?.[0]??g.en).split('\n')[0],first_question:first,last_question:n,question_count:qs.length,planned_primary_accent:primary,planned_speaker_accents:speakers,graphic:!!g.graph});
  return out;
}));
assert.equal(n,100);assert.equal(groups.length,54);assert.equal(groups.filter(g=>g.part===3&&g.passage).length,2);assert.equal(groups.filter(g=>g.part===4&&g.passage).length,2);assert.equal(specs.filter(g=>g.part===3&&Object.keys(g.planned_speaker_accents).length===3).length,2);
const title='TOEIC Listening 08 – Workplace Coordination and Service Improvements';
const test={slug,title,collection:'QEnglishIT 2027',exam_type:'toeic_listening',level:'750',difficulty:3,cefr:'B2',duration_minutes:45,total_questions:100,source:'original',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['toeic','listening','workplace','services'],sections:[{key:'listening',title:'Listening',parts:[1,2,3,4],count:100,minutes:45}],groups};
const target=new Map();for(const q of groups.flatMap(g=>g.questions)){assert(!target.has(q.fingerprint),'Internal duplicate Q'+q.number);target.set(q.fingerprint,q.number);assert.equal(new Set(q.options.map(o=>norm(o.text))).size,q.options.length);}
const transcripts=new Map(groups.map(g=>[norm(g.transcript),g.questions[0].number]));
const prompts=new Map(groups.filter(g=>g.part===2).map(g=>[norm(g.transcript.split('\n')[0].replace(/^Q: /,'')),g.questions[0].number]));
assert.equal(transcripts.size,54);assert.equal(prompts.size,25);
let scanned=0,groupsScanned=0;const collisions=[];
function walk(x,p){if(!x||typeof x!=='object')return;if(x.slug===slug)throw Error('Local slug exists: '+p);if(Array.isArray(x.options)&&('question_text'in x||'correct_answer'in x)){scanned++;const f=questionFingerprint(x);if(target.has(f))collisions.push({kind:'fingerprint',target:target.get(f),path:p,number:x.number});}if(typeof x.transcript==='string'){groupsScanned++;const f=norm(x.transcript);if(transcripts.has(f))collisions.push({kind:'transcript',target:transcripts.get(f),path:p});if(x.part===2){const prompt=norm(x.transcript.split('\n')[0].replace(/^Q: /,''));if(prompts.has(prompt))collisions.push({kind:'prompt',target:prompts.get(prompt),path:p});}}for(const v of Object.values(x))walk(v,p);}
for(const p of discoverContent())if(resolve(p)!==resolve(path))walk(read(p),p);
assert.deepEqual(collisions,[]); assert.equal(new Set(groups.filter(g=>g.part===1).map(g=>norm(g.image_description))).size,6); assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),100); assert.deepEqual(Object.fromEntries(Object.entries(counts).sort()),{'en-AU':20,'en-CA':20,'en-GB':25,'en-US':35});
write(path,test);
const validation=await validateContent([path],{strict:true});console.log(JSON.stringify(validation));assert.equal(validation.errors.length,0);
const pack=blindPack(read(path));write(blindPath,pack);assert.deepEqual(read(blindPath),JSON.parse(JSON.stringify(blindPack(read(path)))));
const answerCounts={three:{},four:{}};for(const q of groups.flatMap(g=>g.questions)){const m=q.options.length===3?answerCounts.three:answerCounts.four;m[q.correct_answer]=(m[q.correct_answer]??0)+1;}
const spec={slug,title,revision:pack.revision,content_path:path,blind_pack:blindPath,exam_type:test.exam_type,level:test.level,difficulty:test.difficulty,cefr:test.cefr,total_questions:100,duration_minutes:45,source:'original',originality:{external_sources_used:false,source_registry:'content/sources/sources.json#original',authoring_inputs:inputs.map(p=>({path:p,sha256:sha(p)}))},part_counts:expected,group_count:groups.length,photo_scenes:6,graphic_groups:4,answer_distribution:answerCounts,difficulty_counts:difficultyCounts,planned_accent_percent:counts,planned_accent_basis:'Primary group accent weighted by item count; individual speaker locales are planned, audio pending.',groups:specs,local:{unique_target_questions:target.size,other_question_objects_scanned:scanned,other_transcripts_scanned:groupsScanned,collisions},validation,hashes:{content_sha256:sha(path),blind_sha256:sha(blindPath)},independent_review:'pending',admin_sample_review:'pending',media:'Text transcripts, photo prompts and graphic tables; rendered audio and photographs pending',database_seeded:false,published:false};
write(specPath,spec);console.log(JSON.stringify({slug,revision:pack.revision,groups:groups.length,counts,answerCounts,difficultyCounts,local:spec.local,hashes:spec.hashes}));
