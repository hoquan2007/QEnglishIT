import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const dir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(dir,'../../..');
const voices = {M:'us_m',W:'uk_f',M1:'uk_m',M2:'us_m',W1:'uk_f',W2:'us_f',N:'uk_m'};
for (const testNo of ['001','002']) {
  const groups = [];
  for(let part=1;part<=4;part++) {
    const file=path.join(dir,`${testNo}-${part}.txt`);
    if(!fs.existsSync(file)) continue;
    const [instructions,transcript,transcript_vi,rows]=fs.readFileSync(file,'utf8').trim().split(/\r?\n---\r?\n/);
    if(!rows) throw Error(`Missing blocks ${file}`);
    const questions=rows.trim().split(/\r?\n/).map((row,i)=>{
      const [kind,stem,vi,values,answerOrEn,enOrVi,lastVi]=row.split('|');
      const gap=['G','S'].includes(kind);
      if(!['G','S','M','T'].includes(kind) || !(gap?enOrVi:lastVi)) throw Error(`Invalid row ${file}:${i+1}`);
      const accepted=gap?values.split('~'):[];
      const options=gap?[]:values.split('~').map((text,j)=>({key:String.fromCharCode(65+j),text}));
      return {number:(part-1)*10+i+1,part,question_type:gap?(kind==='G'?'gap_fill':'short_answer'):kind==='T'?'matching':'mcq',question_text:stem,options,correct_answer:gap?accepted[0]:answerOrEn,answer_data:gap?{accepted,case_sensitive:false,max_words:2}:{},explanation:`EN: ${gap?answerOrEn:enOrVi}\nVI: ${gap?enOrVi:lastVi}`,translation:vi,difficulty:part===1?3:part===4?5:4,tags:['IELTS','listening'],skill_tags:[gap?'detail':kind==='T'?'matching':'paraphrase'],source:'original',independent_review:'pending'};
    });
    if(questions.length!==10) throw Error(`${file} has ${questions.length} questions`);
    const speaker_voices=Object.fromEntries([...new Set([...transcript.matchAll(/^([A-Z][A-Z0-9]*):/gm)].map(m=>m[1]))].map(s=>{if(!voices[s])throw Error(`Unknown speaker ${s}`);return [s,voices[s]];}));
    groups.push({part,section:'listening',instructions,transcript,transcript_vi,passage:null,passage_vi:null,image_description:null,audio_duration_seconds:null,speaker_voices,source:'original',questions});
  }
  console.log(testNo,groups.map(g=>({part:g.part,questions:g.questions.length,words:g.transcript.replace(/^[A-Z][A-Z0-9]*:/gm,'').trim().split(/\s+/).length})));
  if(groups.length!==4) continue;
  const slug=`qe-ielts-l-${testNo}`;
  const test={slug,title:`IELTS Listening ${testNo} – Original Practice`,collection:'QEnglishIT Original IELTS Listening',exam_type:'ielts_listening',level:'B1-C1',cefr:'B2',difficulty:4,duration_minutes:30,total_questions:40,source:'original',status:'draft',is_published:false,independent_review:'pending',admin_sample_review:'pending',tags:['IELTS','listening'],sections:[{key:'listening',title:'Listening',parts:[1,2,3,4],count:40,minutes:30}],groups};
  const output=path.join(root,'content','tests','ielts',`${slug}.json`);
  fs.writeFileSync(output,JSON.stringify(test,null,2)+'\n');
}
