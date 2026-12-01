import fs from 'node:fs';
import assert from 'node:assert/strict';
import {discoverContent,loadContent} from '../../../../scripts/qa/report.mjs';
import {blindPack} from '../../../../scripts/qa/review-tests.mjs';
import {questionFingerprint,validateContent} from '../../../../scripts/validate/validate-content.mjs';
const id=process.argv[2];assert(['002','003'].includes(id));
const dir='content/tests/_specs/_listening002-003-work',slug='qe-listening-'+id;
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const write=(p,d)=>fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n',{flag:'wx'});
const parts=[];let p=0,g;
const pair=s=>{const a=s.split('~');assert.equal(a.length,2,s);return a};
for(const suffix of ['p1-p2','p3','p4']){
 for(const line of fs.readFileSync(dir+'/'+id+'-'+suffix+'.txt','utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean)){
  if(line.startsWith('@')){p=Number(line.slice(1));parts[p]=[];g=null;continue;}
  if(line.startsWith('# ')){g={items:[]};parts[p].push(g);if(p===1)g.scene=line.slice(2);else g.en=line.slice(2).replace(/ (M\d*|W\d*|N): /g,'\n$1: ');continue;}
  if(line.startsWith('% ')){g.vi=line.slice(2).replace(/ (M\d*|W\d*|N): /g,'\n$1: ');continue;}
  if(line.startsWith('& ')){g.graphic=pair(line.slice(2));continue;}
  const a=line.split('|'),count=p===2?3:4;
  assert([count+2,count+3].includes(a.length),line);
  const stem=pair(a[0]),opts=a.slice(1,count+1).map(pair),ex=a[count+1],tag=a[count+2]??(p===1?'photo-description':p===2?'question-response':'detail');
  if(p===2){g={prompt:stem,items:[]};parts[p].push(g);}
  assert(g && ex && opts.every(o=>o.every(Boolean)),line);
  g.items.push({stem,opts,ex,tag});
 }
}
const expected={1:6,2:25,3:39,4:30};
for(const [part,count] of Object.entries(expected)){const gs=parts[part];assert.equal(gs.reduce((a,g)=>a+g.items.length,0),count);for(const g of gs){assert.equal(g.items.length,Number(part)<=2?1:3);if(Number(part)>=3)assert(g.en&&g.vi);}}
let state=Number(id)*7319;
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=Math.floor(state/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let pos;do{const three=shuffle([...'AAAAAAAABBBBBBBBCCCCCCCCC']),four=shuffle([...'A'.repeat(19)+'B'.repeat(19)+'C'.repeat(18)+'D'.repeat(19)]);pos=[...four.slice(0,6),...three,...four.slice(6)];}while(/(.)\1{3}/.test(pos.join('')));
const locales=['en-US','en-GB','en-AU','en-CA'];
const accents=ns=>shuffle(ns.flatMap((n,i)=>Array(n).fill(locales[i])));
const single=accents([11,7,5,8]),triple=accents([8,6,5,4]);
const instructions={1:'Choose the statement that best describes the photograph.',2:'Choose the best response.',3:'Listen and answer the three questions.',4:'Listen and answer the three questions.'};
let n=0;const specs=[],counts={};
const groups=parts.flatMap((gs,part)=>gs.map(g=>{
 const start=n+1;const qs=g.items.map(q=>{
  const key=pos[n++-0],opts=shuffle(q.opts.slice(1));opts.splice(key.charCodeAt(0)-65,0,q.opts[0]);
  const options=opts.map(([text],i)=>({key:'ABCD'[i],text}));
  return {number:n,question_type:'mcq',question_text:part<=2?null:q.stem[0],options,correct_answer:key,explanation:q.ex,translation:[q.stem[1],...opts.map(([,vi],i)=>'('+'ABCD'[i]+') '+vi)].join('\n'),difficulty:part===1?2:3,tags:[q.tag],skill_tags:[q.tag],source:'original'};
 });
 const out={part,section:'listening',instructions:g.graphic?'Listen, refer to the graphic and answer the three questions.':instructions[part],source:'original',audio_duration_seconds:null};
 if(part<=2){out.transcript=(g.prompt?'Q: '+g.prompt[0]+'\n':'')+qs[0].options.map(o=>'('+o.key+') '+o.text).join('\n');out.transcript_vi=(g.prompt?'Q: '+g.prompt[1]+'\n':'')+qs[0].translation.split('\n').slice(1).join('\n');if(g.scene){out.image_description=g.scene;out.image_prompt='Realistic documentary photograph. '+g.scene+' No logos or identifiable public figures.';}}
 else{out.transcript=g.en;out.transcript_vi=g.vi;if(g.graphic)[out.passage,out.passage_vi]=g.graphic;}
 out.questions=qs;
 const primary=part<=2?single.pop():triple.pop(),speakers={};counts[primary]=(counts[primary]??0)+qs.length;
 const labels=part===1?['N']:part===2?['Q','R']:[...new Set([...out.transcript.matchAll(/^(M\d*|W\d*|N):/gm)].map(m=>m[1]))];
 labels.forEach((label,i)=>speakers[label]=locales[(locales.indexOf(primary)+i)%locales.length]);
 specs.push({part,context:(g.scene??g.prompt?.[0]??g.en).split('\n')[0],first_question:start,last_question:n,question_count:qs.length,planned_primary_accent:primary,planned_speaker_accents:speakers});
 return out;
}));
assert.equal(n,100);assert.equal(single.length+triple.length,0);
const title='TOEIC Listening '+Number(id).toString().padStart(2,'0')+' – '+(id==='002'?'Workplace Coordination and Community Services':'Retail Operations and Professional Events');
const test={slug,title,collection:'QEnglishIT 2027',exam_type:'toeic_listening',level:'750',difficulty:3,cefr:'B2',duration_minutes:45,total_questions:100,source:'original',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['toeic','listening','business','services'],sections:[{key:'listening',title:'Listening',parts:[1,2,3,4],count:100,minutes:45}],groups};
const path='content/tests/toeic_listening/'+slug+'.json',specPath='content/tests/_specs/'+slug+'.json',reviewPath='content/_reviews/'+slug+'.blind.json',manifestPath='content/tests/_specs/'+slug+'.manifest.json';
for(const p of [path,specPath,reviewPath,manifestPath])assert(!fs.existsSync(p),'Already exists: '+p);
const target=new Map();for(const g of groups)for(const q of g.questions){const f=questionFingerprint(q);assert(!target.has(f),'Internal collision Q'+q.number);target.set(f,q.number);}
let scanned=0;const collisions=[],fullCounts={};
function walk(x,p){if(!x||typeof x!=='object')return;if(Array.isArray(x.options)&&('question_text'in x||'correct_answer'in x)){scanned++;if(/qe-full-01[56]-listening\.json$/.test(p))fullCounts[p]=(fullCounts[p]??0)+1;const f=questionFingerprint(x);if(target.has(f))collisions.push({target:target.get(f),path:p,number:x.number});}for(const v of Object.values(x))walk(v,p);}
for(const p of discoverContent())walk(read(p),p);
assert.deepEqual(collisions,[]);assert.equal(Object.values(fullCounts).reduce((a,b)=>a+b,0),200);
write(path,test);
const validation=await validateContent([path],{strict:true});
console.log(JSON.stringify({errors:validation.errors,warnings:validation.warnings.map(w=>w.code),counts:validation.counts}));
assert.equal(validation.errors.length,0);
const loaded=loadContent(discoverContent(['tests']),slug)[0].item,pack=blindPack(loaded);write(reviewPath,pack);
const spec={slug,content_path:path,title,exam_type:test.exam_type,level:test.level,difficulty:test.difficulty,total_questions:100,duration_minutes:45,source:'original',originality:{authorship:'Original QEnglishIT author content',external_sources_used:false},planned_part_counts:expected,answer_distribution:{positions:pos.join('')},planned_accent_percent:{'en-US':35,'en-GB':25,'en-AU':20,'en-CA':20},planned_accent_basis:'Primary group accent weighted by item count; speaker locale planned for each labeled speaker. Audio realization pending.',groups:specs};
for(const [locale,count] of Object.entries(spec.planned_accent_percent))assert.equal(counts[locale],count);
write(specPath,spec);
const graphic=groups.flatMap(g=>g.questions).filter(q=>q.tags.includes('graphic')).length;
const manifest={slug,revision:pack.revision,exam_type:test.exam_type,source:'original',total_questions:100,part_counts:expected,photo_scenes:6,graphic_linked_questions:graphic,planned_accents:counts,content_path:path,spec:specPath,blind_pack:reviewPath,independent_review:'pending',admin_sample_review:'pending',media:'Bilingual transcripts, photo scene prompts and graphic data; rendered media pending',published:false,database_seeded:false,validation:{strict:true,errors:0,warnings:[...new Set(validation.warnings.map(w=>w.code))]},local_fingerprints:{unique_target_questions:target.size,other_question_objects_scanned:scanned,full015_016_listening_questions:200,collisions:0}};
write(manifestPath,manifest);console.log(JSON.stringify(manifest));
