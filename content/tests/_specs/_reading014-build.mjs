import fs from 'node:fs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { discoverContent } from '../../../scripts/qa/report.mjs';
import { questionFingerprint, validateContent } from '../../../scripts/validate/validate-content.mjs';
import { blindPack } from '../../../scripts/qa/review-tests.mjs';

const slug='qe-reading-014', base='content/tests/_specs/';
const path='content/tests/toeic_reading/'+slug+'.json';
const specPath=base+slug+'.json', blindPath='content/_reviews/'+slug+'.blind.json';
const inputs=['p5','p6','p7a','p7b','p7c','p7d'].map(x=>base+'_reading014-'+x+'.txt');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,''));
const write=(p,d)=>{const serialized=JSON.stringify(d,null,2)+'\n';if(fs.existsSync(p)){assert.equal(fs.readFileSync(p,'utf8'),serialized,'Existing output differs: '+p);return;}fs.writeFileSync(p,serialized,{flag:'wx',encoding:'utf8'});};
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const norm=s=>String(s??'').normalize('NFC').toLowerCase().replace(/\p{P}/gu,'').replace(/\s+/gu,' ').trim();
const pair=s=>{const x=s.split('~');assert.equal(x.length,2,s);assert(x.every(Boolean),s);return x;};
const parts={5:[],6:[],7:[]};
for(const [i,input] of inputs.entries()){
  const p=i===0?5:i===1?6:7;let g;
  for(const line of fs.readFileSync(input,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim())){
    if(line.startsWith('# ')){assert(p!==5);const [en,vi]=pair(line.slice(2)).map(x=>x.split(' / ').join('\n'));g={en,vi,items:[]};parts[p].push(g);continue;}
    const a=line.split('|');assert.equal(a.length,7,line);
    const item={stem:pair(a[0]),opts:a.slice(1,5).map(pair),ex:a[5],tag:a[6]};
    assert(item.ex&&item.tag,line);
    if(p===5){g={en:null,vi:null,items:[]};parts[p].push(g);}
    assert(g,line);g.items.push(item);
  }
}
const expected={5:30,6:16,7:54}, grammar={};
for(const [p,count] of Object.entries(expected))assert.equal(parts[p].reduce((a,g)=>a+g.items.length,0),count);
assert.equal(parts[5].length,30);assert.equal(parts[6].length,4);assert.equal(parts[7].length,15);
for(const g of parts[5]){assert.equal(g.items.length,1);const {tag,stem}=g.items[0];assert(stem[0].includes('-------'));grammar[tag]=(grammar[tag]??0)+1;}
assert.deepEqual(grammar,{'word-form':8,tense:5,preposition:4,connector:4,pronoun:2,'relative-clause':2,vocabulary:5});
for(const g of parts[6]){assert.equal(g.items.length,4);assert.equal(g.items.filter(q=>q.tag==='sentence-insertion').length,1);}
assert.equal(parts[7].slice(0,10).reduce((a,g)=>a+g.items.length,0),29);
assert(parts[7].slice(0,10).every(g=>g.items.length>=2&&g.items.length<=4&&!g.en.includes('\n---\n')));
assert(parts[7].slice(10).every((g,i)=>g.items.length===5&&g.en.split('\n---\n').length===(i<2?2:3)));
let state=592331;
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){state=(Math.imul(state,1664525)+1013904223)>>>0;const j=Math.floor(state/4294967296*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
let positions;
do{positions=shuffle([...'A'.repeat(25)+'B'.repeat(25)+'C'.repeat(25)+'D'.repeat(25)]);}while(positions[63]!=='C'||/(.)\1{3}/.test(positions.join('')));
const instructions={5:'Choose the word or phrase that best completes the sentence.',6:'Choose the best word, phrase, or sentence for each blank.',7:'Read the text or texts and choose the best answer to each question.'};
let n=100;const specs=[],difficultyCounts={},answerCounts={},part7Skills={};
const groups=Object.entries(parts).flatMap(([part,gs])=>gs.map(g=>{
  const p=+part,first=n+1;
  const qs=g.items.map(q=>{
    const key=positions[n++-100];let opts;
    if(p===7&&q.tag==='sentence-insertion'){opts=[...q.opts].sort((a,b)=>a[0].localeCompare(b[0]));assert.equal(opts[key.charCodeAt(0)-65][0],q.opts[0][0]);}
    else{opts=shuffle(q.opts.slice(1));opts.splice(key.charCodeAt(0)-65,0,q.opts[0]);}
    const options=opts.map(([text],i)=>({key:'ABCD'[i],text}));
    const difficulty=['inference','sentence-insertion'].includes(q.tag)?4:p===5&&q.tag==='word-form'?2:3;
    difficultyCounts[difficulty]=(difficultyCounts[difficulty]??0)+1;answerCounts[key]=(answerCounts[key]??0)+1;
    if(p===7)part7Skills[q.tag]=(part7Skills[q.tag]??0)+1;
    const item={number:n,question_type:q.tag==='sentence-insertion'?'sentence_insert':'mcq',question_text:q.stem[0],options,correct_answer:key,explanation:q.ex,translation:[q.stem[1],...opts.map(([,vi],i)=>'('+'ABCD'[i]+') '+vi)].join('\n'),difficulty,tags:[q.tag],skill_tags:[q.tag],source:'original'};
    item.fingerprint=questionFingerprint(item);return item;
  });
  specs.push({part:p,context:(g.en??g.items[0].stem[0]).split('\n')[0],first_question:first,last_question:n,document_count:p===5?0:g.en.split('\n---\n').length,skills:qs.map(q=>q.tags[0])});
  return {part:p,section:'reading',instructions:instructions[p],passage:g.en,passage_vi:g.vi,transcript:null,transcript_vi:null,source:'original',questions:qs};
}));
assert.equal(n,200);assert.equal(groups.length,49);
for(const k of ['detail','inference','vocabulary-in-context','not-true','sentence-insertion','purpose'])assert(part7Skills[k]);
const title='TOEIC Reading 14 - Operational Services and Practical Coordination';
const difficulty=Math.round(groups.flatMap(g=>g.questions).reduce((s,q)=>s+q.difficulty,0)/100);
const test={slug,title,collection:'QEnglishIT 2027',exam_type:'toeic_reading',level:'750',difficulty,cefr:'B2',duration_minutes:75,total_questions:100,source:'original',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['toeic','reading','operational-services','workplace-coordination','procurement'],sections:[{key:'reading',title:'Reading',parts:[5,6,7],count:100,minutes:75}],groups};
const target=new Map();for(const q of groups.flatMap(g=>g.questions)){assert(!target.has(q.fingerprint),'Internal duplicate Q'+q.number);target.set(q.fingerprint,q.number);assert.equal(new Set(q.options.map(o=>norm(o.text))).size,4);}
const grams=s=>{const words=norm(s).split(' ');return new Set(words.slice(4).map((_,i)=>words.slice(i,i+5).join(' ')));};
const documents=groups.filter(g=>g.passage).flatMap(g=>g.passage.split('\n---\n').map(s=>({number:g.questions[0].number,text:norm(s),grams:grams(s)})));
const collisions=[],nearMatches=[];let scanned=0,passagesScanned=0,maxJaccard=0;
function compare(s,p){for(const segment of s.split(/\n\s*---\s*\n/)){const normalized=norm(segment),other=grams(segment);passagesScanned++;for(const d of documents){if(normalized===d.text)collisions.push({kind:'passage',target:d.number,path:p});if(!other.size||!d.grams.size)continue;if(Math.min(other.size,d.grams.size)/Math.max(other.size,d.grams.size)<0.7)continue;let intersection=0;for(const k of d.grams)if(other.has(k))intersection++;const j=intersection/(other.size+d.grams.size-intersection);maxJaccard=Math.max(maxJaccard,j);if(j>=0.7)nearMatches.push({target:d.number,path:p,similarity:j});}}}
function walk(x,p){if(!x||typeof x!=='object')return;if(x.slug===slug)throw Error('Local slug exists: '+p);if(Array.isArray(x.options)&&('question_text'in x||'correct_answer'in x)){scanned++;const f=questionFingerprint(x);if(target.has(f))collisions.push({kind:'fingerprint',target:target.get(f),path:p,number:x.number});}if(typeof x.passage==='string')compare(x.passage,p);for(const v of Object.values(x))walk(v,p);}
for(const p of discoverContent())if(resolve(p)!==resolve(path))walk(read(p),p);
assert.deepEqual(collisions,[]);assert.deepEqual(nearMatches,[]);
write(path,test);
const validation=await validateContent([path],{strict:true});console.log(JSON.stringify(validation));assert.equal(validation.errors.length,0);
const pack=blindPack(read(path));write(blindPath,pack);assert.deepEqual(read(blindPath),JSON.parse(JSON.stringify(blindPack(read(path)))));
assert(!read(blindPath).groups.some(g=>g.questions.some(q=>'correct_answer'in q||'explanation'in q||'translation'in q)));
const spec={slug,title,revision:pack.revision,content_path:path,blind_pack:blindPath,exam_type:test.exam_type,level:test.level,difficulty,cefr:test.cefr,total_questions:100,duration_minutes:75,source:'original',originality:{external_sources_used:false,source_registry:'content/sources/sources.json#original',authoring_inputs:inputs.map(p=>({path:p,sha256:sha(p)}))},part_counts:expected,group_count:groups.length,part5_grammar:grammar,part6_sentence_insertions:4,part7_document_groups:{single:10,double:2,triple:3},part7_skills:part7Skills,answer_distribution:answerCounts,difficulty_counts:difficultyCounts,groups:specs,local:{unique_target_questions:target.size,other_question_objects_scanned:scanned,other_passage_segments_scanned:passagesScanned,new_passage_segments:documents.length,collisions,near_matches:nearMatches,similarity_method:'Word 5-gram Jaccard, threshold 0.7; comparisons below size-ratio bound skipped',max_jaccard_for_compared_pairs:maxJaccard},validation,hashes:{content_sha256:sha(path),blind_sha256:sha(blindPath)},independent_review:'pending',admin_sample_review:'pending',database_seeded:false,published:false};
write(specPath,spec);console.log(JSON.stringify({slug,revision:pack.revision,groups:groups.length,difficulty,answerCounts,difficultyCounts,part7Skills,local:spec.local,hashes:spec.hashes}));
