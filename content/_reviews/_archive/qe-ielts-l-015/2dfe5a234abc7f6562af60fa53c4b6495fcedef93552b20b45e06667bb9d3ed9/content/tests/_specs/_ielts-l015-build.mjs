import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {questionFingerprint} from '../../../scripts/validate/validate-content.mjs';
import {blindPack} from '../../../scripts/qa/review-tests.mjs';
import {discoverContent,loadContent} from '../../../scripts/qa/report.mjs';

const slug='qe-ielts-l-015';
const root='content/tests/_specs';
const files=['_ielts-l015-p12.json','_ielts-l015-p3.json','_ielts-l015-p4.json'].map(f=>path.join(root,f));
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const sha=v=>createHash('sha256').update(v).digest('hex');
const fileSha=f=>sha(fs.readFileSync(f));
const write=(f,v)=>fs.writeFileSync(f,JSON.stringify(v,null,2)+'\n',{encoding:'utf8',flag:'wx'});
const {p1,p2}=read(files[0]);
const parts=[p1,p2,read(files[1]),read(files[2])];
const instructions=[
  'Questions 1–10: Complete the community kitchen induction booking form. Write NO MORE THAN TWO WORDS AND/OR A NUMBER for each answer. Điền mẫu đăng ký buổi hướng dẫn sử dụng bếp cộng đồng, tối đa hai từ và/hoặc một số cho mỗi đáp án.',
  'Questions 11–15: Choose the correct letter, A, B or C. Questions 16–20: Match each task with a station, A–F. Use each letter at most once. Câu 11–15 chọn A, B hoặc C. Câu 16–20 ghép công việc với khu vực A–F, mỗi chữ cái dùng tối đa một lần.',
  'Questions 21–25: Choose the correct letter, A, B or C. Questions 26–30: Write NO MORE THAN TWO WORDS for each answer. Câu 21–25 chọn A, B hoặc C. Câu 26–30 trả lời tối đa hai từ cho mỗi đáp án.',
  'Questions 31–40: Complete the lecture notes. Write NO MORE THAN TWO WORDS for each answer. Điền ghi chú bài giảng, tối đa hai từ cho mỗi đáp án.'
];
let number=0;
const tags=['IELTS','listening'];
const groups=parts.map((p,i)=>{
  const part=i+1;
  const group={part,section:'listening',instructions:instructions[i],transcript:p.en,transcript_vi:p.vi,passage:null,passage_vi:null,image_description:null,audio_url:null,audio_duration_seconds:null,speaker_voices:p.voices,source:'original',questions:[]};
  const add=(type,en,vi,answer,options,answer_data,reason,reasonVi,skill)=>{
    group.questions.push({number:++number,part,question_type:type,question_text:en,options,correct_answer:answer,answer_data,explanation:'EN: '+reason+'\nVI: '+reasonVi,translation:vi,difficulty:part<=2?3:part===3?4:5,tags,skill_tags:[skill],source:'original',independent_review:'pending'});
  };
  const choose=([en,vi,answer,choices,reason,reasonVi],type)=>{
    const options=choices.map(([text],i)=>({key:String.fromCharCode(65+i),text}));
    add(type,en,vi+'\n'+choices.map(([,v],i)=>String.fromCharCode(65+i)+'. '+v).join('\n'),answer,options,{},reason,reasonVi,type==='matching'?'matching':'comprehension');
  };
  for(const q of p.mcq??[]) choose(q,'mcq');
  for(const [en,vi,answer,reason,reasonVi] of p.matching??[]) choose([en,vi,answer,p.stations,reason,reasonVi],'matching');
  for(const [en,vi,answer,variants,reason,reasonVi] of p.q??[]){
    const suffix=part===1?'NO MORE THAN TWO WORDS AND/OR A NUMBER':'NO MORE THAN TWO WORDS';
    const suffixVi=part===1?'Tối đa hai từ và/hoặc một số.':'Tối đa hai từ.';
    const accepted=[...new Set([answer,...variants])];
    if(accepted.some(a=>a.trim().split(/\s+/).length>2)) throw Error('Answer exceeds word limit: '+en);
    const answerData={accepted,case_sensitive:false,max_words:2};
    add(part===3?'short_answer':'gap_fill',en+' ('+suffix+').',vi+' ('+suffixVi+')',answer,[],answerData,reason,reasonVi,'detail');
  }
  if(group.questions.length!==10)throw Error('Expected ten questions in part '+part);
  return group;
});
const test={slug,title:'IELTS Listening 015 – Original Practice',collection:'QEnglishIT Original IELTS Listening',exam_type:'ielts_listening',level:'B1-C1',cefr:'B2',difficulty:4,duration_minutes:30,total_questions:40,source:'original',status:'draft',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags,sections:[{key:'listening',title:'Listening',parts:[1,2,3,4],count:40,minutes:30}],groups};
const qs=groups.flatMap(g=>g.questions);
const fps=new Set(qs.map(questionFingerprint));
if(fps.size!==40)throw Error('Internal fingerprint duplicate');
const transcripts=new Set(groups.map(g=>g.transcript.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim()));
let scanned_questions=0,scanned_transcripts=0;
const collisions=[];
const existing=discoverContent(['tests']);
for(const {item} of loadContent(existing)){
  if(item.slug===slug)continue;
  for(const g of item.groups??[]){
    if(g.transcript){
      scanned_transcripts++;
      if(transcripts.has(g.transcript.normalize('NFC').toLowerCase().replace(/\s+/g,' ').trim())) collisions.push(item.slug+': transcript');
    }
    for(const q of g.questions??[]){
      scanned_questions++;
      if(fps.has(questionFingerprint(q)))collisions.push(item.slug+': Q'+q.number);
    }
  }
}
if(collisions.length)throw Error('Duplicates: '+collisions.join(', '));
const exam='content/tests/ielts/'+slug+'.json';
const blind='content/_reviews/'+slug+'.blind.json';
const spec='content/tests/_specs/'+slug+'.json';
write(exam,test);
const pack=blindPack(test);
write(blind,pack);
const sections=groups.map((g,i)=>{
  const word_count=g.transcript.replace(/^[A-Z]+:\s*/gm,'').trim().split(/\s+/).length;
  const turn_count=g.transcript.split('\n').length;
  const target_wpm=[125,135,140,145][i];
  const formats={};
  for(const q of g.questions)formats[q.question_type]=(formats[q.question_type]??0)+1;
  return {part:g.part,topic:parts[i].topic,questions:g.questions.map(q=>q.number),formats,audio:{part:g.part,word_count,turn_count,target_wpm,inter_turn_pause_seconds:0.6,estimated_speech_seconds:Math.round(word_count/target_wpm*60+(turn_count-1)*0.6),planned_media_path:'media/tests/'+slug+'/g'+g.part+'.mp3',audio_status:'pending_generation',audio_url:null,actual_duration_seconds:null,speaker_voices:g.speaker_voices}};
});
const mcq_distribution={A:0,B:0,C:0};
for(const q of qs.filter(q=>q.question_type==='mcq'))mcq_distribution[q.correct_answer]++;
const record={slug,exam_type:test.exam_type,difficulty:test.difficulty,duration_minutes:30,total_questions:40,provenance:{source_key:'original',notes:'Original bilingual scripts and questions for community teaching kitchen induction, heritage workshop open day, reusable transport crate research project, and urban bus shelter thermal-comfort lecture. No copied IELTS items. The academic lecture is authored educational content.',source_files:[...files,path.join(root,'_ielts-l015-build.mjs')].map(f=>({path:f.replaceAll('\\','/'),sha256:fileSha(f)}))},sections,answer_bank:Object.fromEntries(qs.map(q=>[q.number,q.correct_answer])),mcq_distribution,duplicate_audit:{unique_fingerprints:fps.size,scanned_files:existing.filter(f=>path.resolve(f)!==path.resolve(exam)).length,scanned_questions,scanned_transcripts,exact_fingerprint_collisions:0,exact_transcript_collisions:0},audio_plan:{status:'pending_generation',target_session_seconds:1800,notes:'Speech durations are estimates. Allow question preview, checking and transitions; verify timing after synthesis. Questions are not spoken by TTS.'},review_status:{independent_answer_review:'pending',admin_sample_review:'pending'},review:{revision:pack.revision,exam_sha256:fileSha(exam),blind_sha256:fileSha(blind),independent_review:'pending',admin_sample_review:'pending',publication_ready:false}};
write(spec,record);
console.log(JSON.stringify({revision:pack.revision,exam_sha256:fileSha(exam),blind_sha256:fileSha(blind),spec_sha256:fileSha(spec),duplicate_audit:record.duplicate_audit,mcq_distribution,sections:sections.map(s=>({part:s.part,words:s.audio.word_count,formats:s.formats}))},null,2));

