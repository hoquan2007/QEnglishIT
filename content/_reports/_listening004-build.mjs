import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { discoverContent } from '../../scripts/qa/report.mjs';
import { questionFingerprint, validateContent } from '../../scripts/validate/validate-content.mjs';
import { blindPack } from '../../scripts/qa/review-tests.mjs';
import { fetchAll } from '../../scripts/db-ops.mjs';
import { createClient } from '@supabase/supabase-js';
const slug='qe-listening-004';
const base='content/tests/_specs/';
const path='content/tests/toeic_listening/'+slug+'.json';
const specPath=base+slug+'.json';
const manifestPath=base+slug+'.manifest.json';
const blindPath='content/_reviews/'+slug+'.blind.json';
const reportPath='content/_reports/'+slug+'-qa.json';
const livePath='content/_reports/'+slug+'-live-preflight.json';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const write=(p,d)=>fs.writeFileSync(p,JSON.stringify(d,null,2)+'\n',{encoding:'utf8',flag:'wx'});
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const norm=s=>String(s??'').normalize('NFC').toLowerCase().replace(/\p{P}/gu,'').replace(/\s+/gu,' ').trim();
const questions=t=>t.groups.flatMap(g=>g.questions);
const outputs=[path,specPath,manifestPath,blindPath,reportPath,livePath];
for(const p of outputs)assert(!fs.existsSync(p),'Already exists: '+p);
const parts=[];let part=0,g;
const pair=s=>{const a=s.split('~');assert.equal(a.length,2,s);return a};
const inputPaths=['p1-p2','p3','p4'].map(s=>base+'_listening004-'+s+'.txt');
for(const input of inputPaths)for(const line of fs.readFileSync(input,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(Boolean)){
  if(line.startsWith('@')){part=Number(line.slice(1));parts[part]=[];g=null;continue;}
  if(line.startsWith('# ')){g={items:[]};parts[part].push(g);if(part===1)g.scene=line.slice(2);else g.en=line.slice(2).replace(/ (M\d*|W\d*|N): /g,'\n$1: ');continue;}
  if(line.startsWith('% ')){g.vi=line.slice(2).replace(/ (M\d*|W\d*|N): /g,'\n$1: ');continue;}
  const a=line.split('|'),count=part===2?3:4;
  assert([count+2,count+3].includes(a.length),line);
  const stem=pair(a[0]),opts=a.slice(1,count+1).map(pair),ex=a[count+1],tag=a[count+2]??(part===1?'photo-description':'question-response');
  if(part===2){g={prompt:stem,items:[]};parts[part].push(g);}
  assert(g && ex && opts.every(o=>o.every(Boolean)),line);
  g.items.push({stem,opts,ex,tag});
}
const expected={1:6,2:25,3:39,4:30};
for(const [p,c] of Object.entries(expected)){
  assert.equal(parts[p].reduce((a,g)=>a+g.items.length,0),c);
  for(const g of parts[p]){assert.equal(g.items.length,Number(p)<=2?1:3);if(Number(p)>=3)assert(g.en&&g.vi);}
}
let state=49173;
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=Math.floor(state/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let pos;
do{const three=shuffle([...'AAAAAAAABBBBBBBBCCCCCCCCC']),four=shuffle([...'A'.repeat(19)+'B'.repeat(19)+'C'.repeat(18)+'D'.repeat(19)]);pos=[...four.slice(0,6),...three,...four.slice(6)];}while(/(.)\1{3}/.test(pos.join('')));
const locales=['en-US','en-GB','en-AU','en-CA'];
const accents=ns=>shuffle(ns.flatMap((n,i)=>Array(n).fill(locales[i])));
const single=accents([11,7,5,8]),triple=accents([8,6,5,4]);
const instructions={1:'Choose the statement that best describes the photograph.',2:'Choose the best response.',3:'Listen and answer the three questions.',4:'Listen and answer the three questions.'};
let n=0;const specs=[],counts={},difficultyCounts={};
const groups=parts.flatMap((gs,p)=>gs.map(g=>{
  const first=n+1;
  const qs=g.items.map(q=>{
    const key=pos[n++],opts=shuffle(q.opts.slice(1));opts.splice(key.charCodeAt(0)-65,0,q.opts[0]);
    const options=opts.map(([text],i)=>({key:'ABCD'[i],text}));
    const difficulty=p===1?2:q.tag==='inference'?4:3;
    difficultyCounts[difficulty]=(difficultyCounts[difficulty]??0)+1;
    return {number:n,question_type:'mcq',question_text:p<=2?null:q.stem[0],options,correct_answer:key,explanation:q.ex,translation:[q.stem[1],...opts.map(([,vi],i)=>'('+'ABCD'[i]+') '+vi)].join('\n'),difficulty,tags:[q.tag],skill_tags:[q.tag],source:'original'};
  });
  const out={part:p,section:'listening',instructions:instructions[p],source:'original',audio_duration_seconds:null};
  if(p<=2){
    out.transcript=(g.prompt?'Q: '+g.prompt[0]+'\n':'')+qs[0].options.map(o=>'('+o.key+') '+o.text).join('\n');
    out.transcript_vi=(g.prompt?'Q: '+g.prompt[1]+'\n':'')+qs[0].translation.split('\n').slice(1).join('\n');
    if(g.scene){out.image_description=g.scene;out.image_prompt='Realistic documentary photograph. '+g.scene+' No logos or identifiable public figures.';}
  }else{out.transcript=g.en;out.transcript_vi=g.vi;}
  out.questions=qs;
  const primary=p<=2?single.pop():triple.pop(),speakers={};
  counts[primary]=(counts[primary]??0)+qs.length;
  const labels=p===1?['N']:p===2?['Q','R']:[...new Set([...out.transcript.matchAll(/^(M\d*|W\d*|N):/gm)].map(m=>m[1]))];
  labels.forEach((label,i)=>speakers[label]=locales[(locales.indexOf(primary)+i)%locales.length]);
  specs.push({part:p,context:(g.scene??g.prompt?.[0]??g.en).split('\n')[0],first_question:first,last_question:n,question_count:qs.length,planned_primary_accent:primary,planned_speaker_accents:speakers});
  return out;
}));
assert.equal(n,100);
const title='TOEIC Listening 04 – Technical Services and Community Operations';
const test={slug,title,collection:'QEnglishIT 2027',exam_type:'toeic_listening',level:'750',difficulty:3,cefr:'B2',duration_minutes:45,total_questions:100,source:'original',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['toeic','listening','business','services','community'],sections:[{key:'listening',title:'Listening',parts:[1,2,3,4],count:100,minutes:45}],groups};
const target=new Map();
for(const q of questions(test)){const fp=questionFingerprint(q);assert(!target.has(fp),'Internal duplicate Q'+q.number);target.set(fp,q.number);assert.equal(new Set(q.options.map(o=>norm(o.text))).size,q.options.length);}
const targetTranscripts=new Map(groups.map(g=>[norm(g.transcript),g.questions[0].number]));
const targetPrompts=new Map(groups.filter(g=>g.part===2).map(g=>[norm(g.transcript.split('\n')[0].replace(/^Q: /,'')),g.questions[0].number]));
assert.equal(targetTranscripts.size,54);assert.equal(targetPrompts.size,25);
let scanned=0,groupsScanned=0;const collisions=[],transcriptCollisions=[],promptCollisions=[];
function walk(x,p){
  if(!x||typeof x!=='object')return;
  if(x.slug===slug)throw Error('Local slug exists: '+p);
  if(Array.isArray(x.options)&&('question_text'in x||'correct_answer'in x)){
    scanned++;const f=questionFingerprint(x);if(target.has(f))collisions.push({target:target.get(f),path:p,number:x.number});
  }
  if(typeof x.transcript==='string'){
    groupsScanned++;const f=norm(x.transcript);if(targetTranscripts.has(f))transcriptCollisions.push({target:targetTranscripts.get(f),path:p});
    if(x.part===2){const prompt=norm(x.transcript.split('\n')[0].replace(/^Q: /,''));if(targetPrompts.has(prompt))promptCollisions.push({target:targetPrompts.get(prompt),path:p});}
  }
  for(const v of Object.values(x))walk(v,p);
}
for(const p of discoverContent())walk(read(p),p);
assert.deepEqual(collisions,[]);assert.deepEqual(transcriptCollisions,[]);assert.deepEqual(promptCollisions,[]);
write(path,test);
const validation=await validateContent([path],{strict:true});
console.log(JSON.stringify({errors:validation.errors,warnings:validation.warnings,counts:validation.counts}));
assert.equal(validation.errors.length,0);
const pack=blindPack(read(path));write(blindPath,pack);
const answerCounts={three:{},four:{}};
for(const q of questions(test)){const m=q.options.length===3?answerCounts.three:answerCounts.four;m[q.correct_answer]=(m[q.correct_answer]??0)+1;}
const spec={slug,content_path:path,title,exam_type:test.exam_type,level:test.level,difficulty:test.difficulty,cefr:test.cefr,total_questions:100,duration_minutes:45,source:'original',originality:{authorship:'Original QEnglishIT author content',external_sources_used:false,source_registry:'content/sources/sources.json#original',authoring_inputs:inputPaths.map(p=>({path:p,sha256:sha(p)}))},planned_part_counts:expected,answer_distribution:{positions:pos.join(''),counts:answerCounts},planned_accent_percent:counts,planned_accent_basis:'Primary group accent weighted by item count; speaker locale planned for each labeled speaker. Audio realization pending.',groups:specs};
write(specPath,spec);
const local={unique_target_questions:target.size,other_question_objects_scanned:scanned,other_transcripts_scanned:groupsScanned,collisions,transcriptCollisions,promptCollisions};
const hashes={content_sha256:sha(path),spec_sha256:sha(specPath),blind_sha256:sha(blindPath)};
assert.deepEqual(read(blindPath),blindPack(read(path)));
const manifest={slug,revision:pack.revision,exam_type:test.exam_type,source:'original',total_questions:100,part_counts:expected,photo_scenes:6,graphic_linked_questions:0,planned_accents:counts,content_path:path,spec:specPath,blind_pack:blindPath,hashes,independent_review:'pending',admin_sample_review:'pending',media:'Bilingual transcripts and photo scene prompts; rendered images and audio pending',published:false,database_seeded:false,validation:{strict:true,errors:0,warnings:validation.warnings.map(w=>w.code)},local_fingerprints:local};
write(manifestPath,manifest);
const qa={timestamp:new Date().toISOString(),slug,revision:pack.revision,part_counts:expected,group_count:groups.length,answer_counts:answerCounts,difficulty_counts:difficultyCounts,validation,local,hashes:{...hashes,manifest_sha256:sha(manifestPath)},revision_integrity:read(manifestPath).revision===blindPack(read(path)).revision,blind_integrity:true,independent_review:'pending',admin_sample_review:'pending',limitations:['Exact fingerprint and normalized transcript checks do not establish semantic originality or human review.','Text-only draft: actual images, audio, accents, timing and graphic-linked items are not realized.'],live_preflight:livePath,published:false,database_seeded:false};
write(reportPath,qa);
console.log(JSON.stringify({slug,revision:pack.revision,groups:groups.length,local,hashes:qa.hashes,answerCounts,difficultyCounts}));
try{
  const sb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
  const tests=await fetchAll(sb,'tests','id,slug,is_published');
  const live=await fetchAll(sb,'questions','id,test_id,number,part,question_type,question_text,options,correct_answer,fingerprint');
  const liveCollisions=live.filter(q=>target.has(questionFingerprint(q))||target.has(q.fingerprint)).map(q=>({id:q.id,test_id:q.test_id,number:q.number}));
  const slugCollisions=tests.filter(t=>t.slug===slug);
  const result={timestamp:new Date().toISOString(),slug,revision:pack.revision,content_sha256:sha(path),liveTests:tests.length,liveQuestions:live.length,liveStaleFingerprints:live.filter(q=>q.fingerprint&&q.fingerprint!==questionFingerprint(q)).length,slugCollisions,liveCollisions,errors:[...slugCollisions.map(()=> 'slug collision'),...liveCollisions.map(()=> 'fingerprint collision')],read_only:true};
  write(livePath,result);console.log(JSON.stringify(result));if(result.errors.length)process.exitCode=1;
}catch(error){const result={timestamp:new Date().toISOString(),slug,revision:pack.revision,status:'blocked',errors:[error.message],read_only:true};write(livePath,result);console.error(JSON.stringify(result));process.exitCode=1;}
