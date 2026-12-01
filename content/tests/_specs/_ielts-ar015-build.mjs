import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {discoverContent} from '../../../scripts/qa/report.mjs';
import {questionFingerprint,validateContent} from '../../../scripts/validate/validate-content.mjs';
import {blindPack} from '../../../scripts/qa/review-tests.mjs';
const slug='qe-ielts-ar-015';
const base='content/tests/_specs/';
const path='content/tests/ielts/'+slug+'.json',specPath=base+slug+'.json',blindPath='content/_reviews/'+slug+'.blind.json';
const inputs=[1,2,3].map(p=>base+'_ielts-ar015-p'+p+'.txt');
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const write=(p,data)=>fs.writeFileSync(p,JSON.stringify(data,null,2)+'\n',{flag:'wx'});
const norm=s=>String(s??'').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,'').replace(/\s+/g,' ').trim();
const instructions=[
'Questions 1–7: Choose TRUE, FALSE or NOT GIVEN according to the passage. Questions 8–13: Complete the notes using NO MORE THAN TWO WORDS AND/OR A NUMBER from the passage. Numbers may be written in words or figures.',
'Questions 14–18: Choose the most appropriate heading from A–G for each indicated paragraph. Use each heading at most once. Questions 19–22: Answer using NO MORE THAN TWO WORDS from the passage. Questions 23–26: Choose ONE answer, A, B, C or D.',
'Questions 27–30: Which paragraph, A–G, contains the following information? You may use any letter more than once. Questions 31–36: Choose YES, NO or NOT GIVEN according to the views of the writer. Questions 37–40: Choose ONE answer, A, B, C or D.'
];
const blocks=[
[{type:'tfng',first:1,last:7},{type:'gap_fill',first:8,last:13,max_words:2}],
[{type:'matching',first:14,last:18},{type:'short_answer',first:19,last:22,max_words:2},{type:'mcq',first:23,last:26}],
[{type:'matching',first:27,last:30},{type:'ynng',first:31,last:36},{type:'mcq',first:37,last:40}]
];
let number=0;
const titles=[],wordCounts=[],paragraphs=[];
const pair=s=>{const a=s.split('~');assert.equal(a.length,2,s);return a;};
const groups=inputs.map((input,i)=>{
  const part=i+1,lines=fs.readFileSync(input,'utf8').trim().split(/\r?\n/);
  const [title,titleVi]=pair(lines.shift());titles.push(title);
  const split=lines.indexOf('@@QUESTIONS');assert(split>0);
  const context=lines.slice(0,split),questionLines=lines.slice(split+1);
  const headingIndex=context.indexOf('@@HEADINGS');
  const body=headingIndex<0?context:context.slice(0,headingIndex);
  const en=[],vi=[];
  for(let j=0;j<body.length;j+=3){assert.equal(body[j+1],'~');assert(body[j+2]);en.push(body[j]);vi.push(body[j+2]);}
  const wordCount=en.reduce((a,p)=>a+p.replace(/^[A-Z]\. /,'').split(/\s+/).length,0);
  wordCounts.push(wordCount);paragraphs.push(...en.map(p=>norm(p.replace(/^[A-Z]\. /,''))));
  const headings=headingIndex<0?[]:context.slice(headingIndex+1).map(s=>{const [key,e,v]=s.split('|');return [key,e,v];});
  const questions=questionLines.map(line=>{
    const [type,rawAnswer,stem,stemVi,ex,exVi,...choices]=line.split('|');
    const n=++number,block=blocks[i].find(b=>n>=b.first&&n<=b.last);
    assert.equal(type,block.type,line);assert(stem&&stemVi&&ex&&exVi);
    let rows=[],answerData={},correct=rawAnswer;
    if(type==='tfng')rows=[['T','TRUE','Đúng'],['F','FALSE','Sai'],['NG','NOT GIVEN','Không có thông tin']];
    if(type==='ynng')rows=[['Y','YES','Có'],['N','NO','Không'],['NG','NOT GIVEN','Không có thông tin']];
    if(type==='matching')rows=part===2?headings:[...'ABCDEFG'].map(k=>[k,'Paragraph '+k,'Đoạn '+k]);
    if(type==='mcq'){assert.equal(choices.length,4);rows=choices.map((s,j)=>['ABCD'[j],...pair(s)]);}
    if(block.max_words){const accepted=rawAnswer.split(';');correct=accepted[0];assert(accepted.every(a=>a.split(/\s+/).length<=block.max_words));assert(accepted.every(a=>(' '+norm(en.join(' '))+' ').includes(' '+norm(n===12&&a==='1 month'?'one month':a)+' ')));answerData={accepted,case_sensitive:false,max_words:block.max_words};}
    else{assert(rows.some(r=>r[0]===correct));assert.equal(new Set(rows.map(r=>norm(r[1]))).size,rows.length);}
    const q={number:n,part,question_type:type,question_text:stem,options:rows.map(([key,text])=>({key,text})),correct_answer:correct,answer_data:answerData,explanation:'EN: '+ex+'\nVI: '+exVi,translation:[stemVi,...rows.map(([k,e,v])=>k+'. '+v)].join('\n'),difficulty:part+2,tags:['reading'],skill_tags:[type],source:'original',independent_review:'pending'};
    q.fingerprint=questionFingerprint(q);return q;
  });
  return {part,section:'reading',instructions:instructions[i],passage:'## Reading Passage '+part+' — '+title+'\n\n'+en.join('\n\n'),passage_vi:'## Bài đọc '+part+' — '+titleVi+'\n\n'+vi.join('\n\n'),transcript:null,transcript_vi:null,image_description:null,audio_duration_seconds:null,source:'original',questions};
});
assert.equal(number,40);assert.deepEqual(groups.map(g=>g.questions.length),[13,13,14]);assert(wordCounts.reduce((a,b)=>a+b,0)>=2150);
const test={slug,title:'IELTS Academic Reading 15 – Original Practice',collection:'QEnglishIT Original IELTS Academic Reading',exam_type:'ielts_academic_reading',level:'B2-C1',cefr:'B2',difficulty:4,duration_minutes:60,total_questions:40,source:'original',status:'draft',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['IELTS','academic','reading'],sections:[{key:'reading',title:'Academic Reading',parts:[1,2,3],count:40,minutes:60}],groups};
const qs=groups.flatMap(g=>g.questions);
const target=new Map(qs.map(q=>[q.fingerprint,q.number]));assert.equal(target.size,40);
const bodies=new Set(groups.map(g=>norm(g.passage.split('\n\n').slice(1).join(' '))));
const paraSet=new Set(paragraphs);assert.equal(paraSet.size,paragraphs.length);
let questionsScanned=0,passagesScanned=0,paragraphsScanned=0;
const collisions=[];
function walk(x,p){
  if(!x||typeof x!=='object')return;
  if(x.slug===slug)throw Error('Local slug exists: '+p);
  if(Array.isArray(x.options)&&('question_text'in x||'correct_answer'in x)){
    questionsScanned++;const f=questionFingerprint(x);if(target.has(f))collisions.push({kind:'fingerprint',question:target.get(f),file:p});
  }
  if(typeof x.passage==='string'){
    passagesScanned++;
    const body=x.passage.replace(/^##[^\n]*\n+/,'');
    if(bodies.has(norm(body))||bodies.has(norm(x.passage)))collisions.push({kind:'passage',file:p});
    for(const paragraph of body.split(/\n+/).filter(Boolean)){
      paragraphsScanned++;
      if(paraSet.has(norm(paragraph.replace(/^[A-Z]\. /,''))))collisions.push({kind:'paragraph',file:p});
    }
  }
  for(const v of Object.values(x))walk(v,p);
}
for(const p of discoverContent())if(resolve(p)!==resolve(path))walk(read(p),p);
assert.deepEqual(collisions,[]);
write(path,test);
const validation=await validateContent([path],{strict:true});assert.equal(validation.errors.length,0,JSON.stringify(validation));
const pack=blindPack(test);write(blindPath,pack);assert.deepEqual(read(blindPath),JSON.parse(JSON.stringify(blindPack(read(path)))));
const answerDistribution={};for(const q of qs){const d=answerDistribution[q.question_type]??={};d[q.correct_answer]=(d[q.correct_answer]??0)+1;}
const spec={slug,exam_type:test.exam_type,duration_minutes:60,total_questions:40,difficulty:4,source:'original',publication:'draft',provenance:{authorship:'Original AI-assisted educational writing for QEnglishIT; no external passages, questions, translations or keys used.',scenario_status:'Passages 1 and 2 describe fictional and illustrative projects; passage 3 is an original argument using hypothetical examples.',source_key:'original',source_registry:'content/sources/sources.json#original',authoring_inputs:inputs.map(path=>({path,sha256:sha(path)}))},word_count:{method:'English body words; excluding headings and paragraph labels',per_passage:wordCounts,total:wordCounts.reduce((a,b)=>a+b,0)},passages:titles.map((title,i)=>({part:i+1,title,blocks:blocks[i]})),answer_bank:Object.fromEntries(qs.map(q=>[q.number,q.correct_answer])),answer_distribution:answerDistribution,local_duplicate_audit:{questions_scanned:questionsScanned,passages_scanned:passagesScanned,paragraphs_scanned:paragraphsScanned,unique_fingerprints:target.size,collisions,method:'Exact normalized passage/paragraph text and question fingerprints across discovered local content; not semantic similarity.'},validation,independent_review:'pending',admin_sample_review:'pending',database_seeded:false,published:false,revision:pack.revision,hashes:{content_sha256:sha(path),blind_sha256:sha(blindPath)}};
write(specPath,spec);
console.log(JSON.stringify({revision:pack.revision,words:spec.word_count,audit:spec.local_duplicate_audit,distribution:answerDistribution,validation,hashes:{...spec.hashes,spec_sha256:sha(specPath)}}));
