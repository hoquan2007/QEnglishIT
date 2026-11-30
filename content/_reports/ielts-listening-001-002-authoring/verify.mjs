import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {validateContent,questionFingerprint} from '../../../scripts/validate/validate-content.mjs';
import {discoverContent,loadContent} from '../../../scripts/qa/report.mjs';
import {blindPack} from '../../../scripts/qa/review-tests.mjs';
import {listeningJobs,transcriptTurns} from '../../../scripts/audio/tts-listening.mjs';
import {config,voiceFor} from '../../../scripts/audio/lib.mjs';
import {fetchAll} from '../../../scripts/db-ops.mjs';
import {createClient} from '@supabase/supabase-js';

const dir=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(dir,'../../..');
const slugs=['qe-ielts-l-001','qe-ielts-l-002'];
const files=slugs.map(s=>path.join(root,'content/tests/ielts',s+'.json'));
const tests=files.map(f=>JSON.parse(fs.readFileSync(f,'utf8')));
const sha=value=>createHash('sha256').update(value).digest('hex');
const save=(f,obj)=>fs.writeFileSync(f,JSON.stringify(obj,null,2)+'\n');
const questions=t=>t.groups.flatMap(g=>g.questions);
const targets=new Map();
const check=(ok,message)=>{if(!ok)throw Error(message);};
for(const t of tests){
  check(t.groups.length===4&&questions(t).length===40,`${t.slug}: invalid group count`);
  for(const [i,g] of t.groups.entries()){
    check(g.part===i+1&&g.questions.length===10,`${t.slug}: invalid part ${i+1}`);
    for(const q of g.questions){
      const fp=questionFingerprint(q);
      check(!targets.has(fp),`New question duplicate ${t.slug}/${q.number}`);
      targets.set(fp,{slug:t.slug,number:q.number});
      if(['gap_fill','short_answer'].includes(q.question_type)){
        check(q.answer_data.max_words===2,`Missing word limit ${t.slug}/${q.number}`);
        check(q.answer_data.accepted.every(a=>a.trim().split(/\s+/).length<=2),`Overlong accepted answer ${t.slug}/${q.number}`);
      }
    }
  }
}
const validation=await validateContent(files,{strict:true});
check(validation.errors.length===0,'Strict validation failed');
const local=loadContent(discoverContent(['tests']));
const localMatches=[];let localQuestions=0,localTests=0;
for(const {item:t} of local){
  if(slugs.includes(t.slug))continue;
  localTests++;
  for(const q of questions(t)){
    localQuestions++;
    const match=targets.get(questionFingerprint(q));
    if(match)localMatches.push({candidate:match,existing:{slug:t.slug,number:q.number}});
  }
}
check(localMatches.length===0,'Local fingerprint collision');
const cfg=config(path.join(root,'scripts/audio/local.config.json'));
const ttsInput=tests.map(t=>({slug:t.slug,difficulty:t.difficulty,groups:t.groups.map((g,i)=>({part:g.part,section:g.section,group_order:i+1,transcript:g.transcript,speaker_voices:g.speaker_voices,questions:[]}))}));
const jobs=listeningJobs(ttsInput);
check(jobs.length===8,'Expected 8 audio jobs');
const jobSummary=jobs.map(job=>{
  const t=tests.find(t=>t.slug===job.owner_key.test_slug),g=t.groups[job.owner_key.group_order-1];
  check(JSON.stringify(job.turns)===JSON.stringify(transcriptTurns(g.transcript,g.part)),`Transcript mismatch ${job.relative}`);
  return {path:job.relative,owner_key:job.owner_key,turns:job.turns.length,words:job.turns.map(t=>t.en).join(' ').trim().split(/\s+/).length,transcript_sha256:sha(g.transcript),speakers:Object.fromEntries([...new Set(job.turns.map(t=>t.speaker))].map(s=>{const key=job.speakers[s]||cfg.speakers[s],voice=voiceFor(cfg,key);return [s,{key,id:voice.id,locale:voice.locale}];}))};
});
const inputFile=path.join(dir,'tts-input.json');
save(inputFile,ttsInput);
const testSummary=tests.map((t,i)=>{
  const pack=blindPack(t),blindFile=path.join(root,'content/_reviews',t.slug+'.blind.json');
  check(JSON.stringify(JSON.parse(fs.readFileSync(blindFile,'utf8')))===JSON.stringify(pack),`Blind pack mismatch ${t.slug}`);
  return {slug:t.slug,path:files[i],file_sha256:sha(fs.readFileSync(files[i])),blind_file:blindFile,blind_revision:pack.revision,questions:questions(t).length,types:questions(t).reduce((acc,q)=>(acc[q.question_type]=(acc[q.question_type]||0)+1,acc),{})};
});
const report={verified_at:new Date().toISOString(),tests:testSummary,strict:validation,local:{existing_tests:localTests,existing_questions:localQuestions,candidate_questions:targets.size,collisions:localMatches},tts:{input:inputFile,input_sha256:sha(fs.readFileSync(inputFile)),jobs:jobSummary,mode:'speech only; question arrays intentionally empty to prevent TOEIC-specific question narration in parts 3/4',generated:false},live:{status:'pending'}};
const reportFile=path.join(dir,'verification.json');
save(reportFile,report);
console.log(JSON.stringify({strict_errors:validation.errors.length,local:report.local,tts_jobs:jobs.length,tests:testSummary},null,2));
if(process.argv.includes('--live')){
  try{
    check(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.SUPABASE_SECRET_KEY,'Missing database environment');
    const sb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL,process.env.SUPABASE_SECRET_KEY,{auth:{persistSession:false,autoRefreshToken:false}});
    const liveQuestions=await fetchAll(sb,'questions','test_id,number,fingerprint,question_text,options');
    const liveTests=await fetchAll(sb,'tests','id,slug');
    const names=new Map(liveTests.map(t=>[t.id,t.slug]));
    const collisions=[];let nullFingerprints=0;
    for(const q of liveQuestions){
      if(!q.fingerprint)nullFingerprints++;
      const fps=new Set([questionFingerprint(q),q.fingerprint].filter(Boolean));
      for(const fp of fps){const candidate=targets.get(fp);if(candidate)collisions.push({candidate,existing:{slug:names.get(q.test_id),number:q.number}});}
    }
    const existingSlugs=liveTests.filter(t=>slugs.includes(t.slug)).map(t=>t.slug);
    report.live={status:collisions.length||existingSlugs.length?'fail':'pass',tests:liveTests.length,questions:liveQuestions.length,null_fingerprints_recomputed:nullFingerprints,collisions,existing_slugs:existingSlugs,read_only:true};
  }catch(error){report.live={status:'unverified',error:error.message,read_only:true};}
  save(reportFile,report);
  console.log(JSON.stringify(report.live));
  if(report.live.status!=='pass')process.exitCode=1;
}
