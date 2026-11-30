import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { questionFingerprint, validateContent } from '../../../scripts/validate/validate-content.mjs';
import { blindPack } from '../../../scripts/qa/review-tests.mjs';

const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir, '../../..');
const slug = 'qe-ielts-l-003';
const examPath = 'content/tests/ielts/' + slug + '.json';
const specPath = 'content/tests/_specs/' + slug + '.json';
const blindPath = 'content/_reviews/' + slug + '.blind.json';
const manifestPath = 'content/_reports/' + slug + '-manifest.json';
const voices = [{M:'us_m',W:'uk_f'},{N:'uk_m'},{M:'uk_m',W:'us_f'},{N:'us_m'}];
const topics = ['Guided cycle ride booking','Observatory open night','University wayfinding research project','Urban wildlife acoustic monitoring'];
const words = text => (text.replace(/^[A-Z][A-Z0-9]*:\s*/gm,'').match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu) ?? []).length;
const write = (name, value) => fs.writeFileSync(path.join(root,name), JSON.stringify(value,null,2)+'\n', 'utf8');
const sha = name => createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex');
const assert = (condition, message) => { if (!condition) throw Error(message); };
const groups = [];
const audioPlans = [];
for (let part=1;part<=4;part++) {
  const file = path.join(dir,`003-${part}.txt`);
  const blocks = fs.readFileSync(file,'utf8').trim().split(/\r?\n---\r?\n/);
  assert(blocks.length===4, 'Invalid source blocks '+file);
  const [instructions,transcript,transcript_vi,rows] = blocks;
  const questions = rows.split(/\r?\n/).map((row,i) => {
    const [kind,stem,vi,values,answerOrEn,enOrVi,lastVi] = row.split('|');
    const gap = ['G','S'].includes(kind);
    assert(['G','S','M','T'].includes(kind) && (gap?enOrVi:lastVi), 'Invalid row '+file+':'+(i+1));
    const accepted = gap ? values.split('~') : [];
    const options = gap ? [] : values.split('~').map((text,j)=>({key:String.fromCharCode(65+j),text}));
    const difficulty = part===1 ? (i<3?2:3) : part===2 ? (i<5?3:4) : part===3 ? 4 : (i<3?4:5);
    const question_text = gap ? stem+' (NO MORE THAN TWO WORDS'+(part===1?' AND/OR A NUMBER':'')+').' : stem;
    const translation = kind==='G' ? vi+' (Tối đa hai từ'+(part===1?' và/hoặc một số':'')+'.)' : vi;
    const q = {number:(part-1)*10+i+1,part,question_type:gap?(kind==='G'?'gap_fill':'short_answer'):kind==='T'?'matching':'mcq',
      question_text,options,correct_answer:gap?accepted[0]:answerOrEn,answer_data:gap?{accepted,case_sensitive:false,max_words:2}:{},
      explanation:`EN: ${gap?answerOrEn:enOrVi}\nVI: ${gap?enOrVi:lastVi}`,translation,difficulty,
      tags:['IELTS','listening'],skill_tags:[gap?'detail':kind==='T'?'matching':'paraphrase'],source:'original',independent_review:'pending'};
    if (gap) assert(accepted.every(a=>a.trim().split(/\s+/).length<=2),'Word limit Q'+q.number);
    else assert(options.some(o=>o.key===q.correct_answer),'Invalid key Q'+q.number);
    return q;
  });
  assert(questions.length===10,'Wrong group count '+part);
  const labels = text=>[...text.matchAll(/^([A-Z][A-Z0-9]*):/gm)].map(m=>m[1]);
  assert(JSON.stringify(labels(transcript))===JSON.stringify(labels(transcript_vi)),'Bilingual turn mismatch '+part);
  assert(labels(transcript).every(s=>voices[part-1][s]),'Unmapped voice '+part);
  const wordCount = words(transcript);
  const targetWpm = [125,135,140,145][part-1];
  const turnCount = labels(transcript).length;
  const estimatedSpeechSeconds = Math.round(wordCount/targetWpm*60+Math.max(0,turnCount-1)*0.6);
  audioPlans.push({part,word_count:wordCount,turn_count:turnCount,target_wpm:targetWpm,inter_turn_pause_seconds:0.6,
    estimated_speech_seconds:estimatedSpeechSeconds,planned_media_path:`media/tests/${slug}/g${part}.mp3`,
    audio_status:'pending_generation',audio_url:null,actual_duration_seconds:null,speaker_voices:voices[part-1]});
  groups.push({part,section:'listening',instructions,transcript,transcript_vi,passage:null,passage_vi:null,image_description:null,
    audio_url:null,audio_duration_seconds:null,speaker_voices:voices[part-1],source:'original',questions});
}
const test = {slug,title:'IELTS Listening 003 – Original Practice',collection:'QEnglishIT Original IELTS Listening',exam_type:'ielts_listening',
  level:'B1-C1',cefr:'B2',difficulty:4,duration_minutes:30,total_questions:40,source:'original',status:'draft',is_published:false,
  independent_review:'pending',admin_sample_review:'pending',tags:['IELTS','listening'],
  sections:[{key:'listening',title:'Listening',parts:[1,2,3,4],count:40,minutes:30}],groups};
const questions = groups.flatMap(g=>g.questions);
const answerBank=Object.fromEntries(questions.map(q=>[q.number,q.correct_answer]));
const countBy = (items, key) => items.reduce((a,item)=>(a[item[key]]=(a[item[key]]??0)+1,a),{});
const choiceDistribution = countBy(questions.filter(q=>q.question_type==='mcq'),'correct_answer');
const fp = new Map(questions.map(q=>[questionFingerprint(q),q.number]));
assert(fp.size===40,'Internal fingerprint collision');
const ngrams = text => {
  const tokens=(text.toLowerCase().match(/[\p{L}\p{N}]+/gu)??[]);
  return new Set(tokens.slice(0,-4).map((_,i)=>tokens.slice(i,i+5).join(' ')));
};
const jaccard=(a,b)=>{
  let intersection=0;
  for(const token of a) if(b.has(token)) intersection++;
  return intersection/(a.size+b.size-intersection || 1);
};
function* jsonFiles(folder) {
  for(const entry of fs.readdirSync(folder,{withFileTypes:true})) {
    if(entry.name.startsWith('_') || entry.isSymbolicLink()) continue;
    const file=path.join(folder,entry.name);
    if(entry.isDirectory()) yield* jsonFiles(file);
    else if(entry.name.endsWith('.json')) yield file;
  }
}
const candidateSets=groups.map(g=>ngrams(g.transcript));
const duplicates=[],nearDuplicates=[];
const closest=groups.map(g=>({part:g.part,similarity:0}));
let bankFiles=0,bankQuestions=0,bankTexts=0;
for(const file of jsonFiles(path.join(root,'content/tests'))) {
  if(path.resolve(file)===path.resolve(root,examPath)) continue;
  const parsed=JSON.parse(fs.readFileSync(file,'utf8'));
  bankFiles++;
  for(const existing of Array.isArray(parsed)?parsed:[parsed]) {
    for(const g of existing.groups??[]) {
      for(const q of g.questions??[]) {
        bankQuestions++;
        const number=fp.get(questionFingerprint(q));
        if(number) duplicates.push({number,existing:existing.slug,existing_number:q.number,file:path.relative(root,file)});
      }
      for(const field of ['transcript','passage']) if(typeof g[field]==='string' && g[field].trim()) {
        bankTexts++;
        const set=ngrams(g[field]);
        for(const [i,candidate] of candidateSets.entries()) {
          const similarity=jaccard(candidate,set);
          if(similarity>closest[i].similarity) closest[i]={part:i+1,similarity,existing:existing.slug,existing_part:g.part,field};
          if(similarity>=0.7) nearDuplicates.push({part:i+1,similarity,existing:existing.slug,existing_part:g.part,field});
        }
      }
    }
  }
}
assert(!duplicates.length && !nearDuplicates.length,JSON.stringify({duplicates,nearDuplicates}));
const spec={slug,exam_type:test.exam_type,difficulty:4,duration_minutes:30,total_questions:40,
  provenance:{source_key:'original',notes:'Original scripts, fictional names, venues and study examples; no copied IELTS material.'},
  sections:groups.map((g,i)=>({part:g.part,topic:topics[i],questions:g.questions.map(q=>q.number),formats:countBy(g.questions,'question_type'),audio:audioPlans[i]})),
  answer_bank:answerBank,mcq_distribution:choiceDistribution,
  audio_plan:{status:'pending_generation',target_session_seconds:1800,notes:'Estimated speech durations are planning estimates, not measured audio. Allow question preview, answer checking and part transitions; verify actual timing after synthesis. IELTS questions are not read aloud by the TTS pipeline.'},
  review_status:{independent_answer_review:'pending',admin_sample_review:'pending'}};
write(examPath,test);
const validation=await validateContent(path.join(root,examPath),{strict:true});
assert(validation.errors.length===0,JSON.stringify(validation.errors));
write(specPath,spec);
const blind=blindPack(test);
write(blindPath,blind);
assert(blind.groups.flatMap(g=>g.questions).length===40,'Wrong blind count');
assert(blind.groups.every(g=>g.questions.every(q=>Object.keys(q).sort().join(',')==='number,options,question_text,question_type')),'Blind question leakage');
const manifest={slug,status:'draft_validated',exam_path:examPath,exam_sha256:sha(examPath),spec_path:specPath,spec_sha256:sha(specPath),
  blind_path:blindPath,blind_sha256:sha(blindPath),blind_revision:blind.revision,questions:40,sections:4,duration_minutes:30,
  question_types:countBy(questions,'question_type'),difficulty_distribution:countBy(questions,'difficulty'),mcq_distribution:choiceDistribution,
  audio_status:'pending_generation',audio_plans:audioPlans,estimated_speech_seconds:audioPlans.reduce((n,a)=>n+a.estimated_speech_seconds,0),
  strict_validation:validation,duplicate_scan:{bank_files:bankFiles,bank_questions:bankQuestions,bank_texts:bankTexts,exact_fingerprint_matches:duplicates,
    jaccard_5gram_threshold:0.7,near_duplicate_matches:nearDuplicates,closest},independent_review:'pending',admin_sample_review:'pending',
  seeded:false,db_writes:false,notes:['Global import manifest is reserved for completed imports.','Audio assets and measured durations remain pending.']};
write(manifestPath,manifest);
console.log(JSON.stringify(manifest,null,2));
