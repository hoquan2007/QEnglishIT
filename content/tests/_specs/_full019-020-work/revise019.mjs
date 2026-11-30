import fs from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {discoverContent,loadContent} from '../../../../scripts/qa/report.mjs';
import {blindPack} from '../../../../scripts/qa/review-tests.mjs';
import {questionFingerprint,validateContent} from '../../../../scripts/validate/validate-content.mjs';
const base='qe-full-019',specDir='content/tests/_specs',reviewDir='content/_reviews',work=specDir+'/_full019-020-work';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2)+'\n');
const manifestPath=specDir+'/'+base+'.manifest.json',manifest=read(manifestPath);
const old='8d9763f7044ebc70ad8310d082df7a1b31a6e72cd43438645024a0b661e17794';
assert.equal(manifest.revision,old);
const paths=manifest.shards, specs=manifest.specs, shards=paths.map(read);
assert.equal(blindPack(loadContent(discoverContent(['tests']),base)[0].item).revision,old);
const changes={
23:{option:["No, the projector in this room is available all day.","Không, máy chiếu trong phòng này dùng được cả ngày."],vi:"Máy chiếu hiện tại dùng được cả ngày nên không cần đặt thêm.",en:"The current projector is available all day, so another reservation is unnecessary."},
92:{option:["Meal pickup at a kiosk in Building C","Nhận bữa ăn tại ki-ốt ở tòa C"]},
145:{passage:["streets that climb the hillside.","streets that climb the hillside at gradients of up to 15 percent."],passageVi:["lên sườn đồi.","lên sườn đồi với độ dốc lên tới 15%."],vi:"Độ dốc tới 15% và khuyến nghị giày phù hợp với từ steep.",en:"A gradient of up to 15 percent and the footwear advice specifically support steep."},
150:{option:["Whether the chairs can be reupholstered locally","Liệu có thể bọc lại ghế ở gần đó không"]},
168:{passage:["The replacement takes less than five minutes and requires no tools.","Once the old base is detached, align the new base and turn it clockwise until it clicks. The entire replacement takes less than five minutes and requires no tools."],passageVi:["Việc thay thế mất chưa đầy năm phút và không cần dụng cụ.","Sau khi tháo đế cũ, căn chỉnh đế mới và xoay theo chiều kim đồng hồ đến khi nghe tiếng khớp. Toàn bộ việc thay thế mất chưa đầy năm phút và không cần dụng cụ."],vi:"Vị trí [1] đưa ra bước tháo đế trước khi câu tiếp theo yêu cầu lắp đế mới sau khi đã tháo đế cũ.",en:"Position [1] introduces removal before the next sentence explicitly instructs the reader to attach the new base once the old one is detached."}
};
for(const t of shards)for(const g of t.groups)for(const q of g.questions){
 const c=changes[q.number];if(!c)continue;
 if(c.option){const o=q.options.find(o=>o.key===q.correct_answer);const before=o.text;o.text=c.option[0];const lines=q.translation.split('\n');const i=lines.findIndex(l=>l.startsWith('('+o.key+') '));assert(i>=0);const beforeVi=lines[i];lines[i]='('+o.key+') '+c.option[1];q.translation=lines.join('\n');if(g.part===2){g.transcript=g.transcript.replace(before,o.text);g.transcript_vi=g.transcript_vi.replace(beforeVi,lines[i]);}}
 if(c.passage){assert(g.passage.includes(c.passage[0]));g.passage=g.passage.replace(...c.passage);g.passage_vi=g.passage_vi.replace(...c.passageVi);}
 if(c.vi)q.explanation='VI: '+c.vi+'\nEN: '+c.en;
}
const target=new Map();for(const t of shards)for(const g of t.groups)for(const q of g.questions){const f=questionFingerprint(q);assert(!target.has(f));target.set(f,q.number);}
let scanned=0;const collisions=[];function walk(x,p){if(!x||typeof x!=='object')return;if(Array.isArray(x.options)&&('question_text'in x||'correct_answer'in x)){scanned++;const f=questionFingerprint(x);if(target.has(f))collisions.push({target:target.get(f),path:p,number:x.number});}for(const v of Object.values(x))walk(v,p);}
for(const p of discoverContent())if(!paths.some(t=>resolve(t)===resolve(p)))walk(read(p),p);assert.deepEqual(collisions,[]);
const oldBytes=paths.map(p=>fs.readFileSync(p));let valid;
try{paths.forEach((p,i)=>write(p,shards[i]));valid=await validateContent(paths,{strict:true});assert.equal(valid.errors.length,0,JSON.stringify(valid));}catch(e){paths.forEach((p,i)=>fs.writeFileSync(p,oldBytes[i]));throw e;}
const pack=blindPack(loadContent(discoverContent(['tests']),base)[0].item);assert.notEqual(pack.revision,old);
const archive=reviewDir+'/_archive';fs.mkdirSync(archive,{recursive:true});
for(const ext of ['answers','result','blind']){const p=reviewDir+'/'+base+'.'+ext+'.json',a=archive+'/'+base+'.'+old+'.'+ext+'.json';assert.equal(read(p).revision,old);fs.copyFileSync(p,a,fs.constants.COPYFILE_EXCL);fs.unlinkSync(p);}
write(manifest.blind_pack,pack);
for(const p of specs){const x=read(p);x.revision=pack.revision;x.editorial_revision={previous_revision:old,changed_questions:Object.keys(changes).map(Number),review:'pending'};write(p,x);}
for(const p of fs.readdirSync(work).filter(n=>/^qe-full-019-p[2467](?:-chunk[0-9]+)?\.json$/.test(n))){
 const path=work+'/'+p,gs=read(path);let changed=false;
 for(const g of gs)for(const q of g.items){const c=changes[q.number];if(!c)continue;changed=true;if(c.option)q.opts[0]=c.option;if(c.passage){g.en=g.en.replace(...c.passage);g.vi=g.vi.replace(...c.passageVi);}if(c.vi){q.ex=c.vi;q.eng=c.en;}}
 // Raw chunk question numbers may be absent; match against the original numbered part by its exact stem/options.
 if(!changed && p.includes('-chunk')){const part=Number(p.match(/-p(\d)/)[1]);const all=read(work+'/'+base+'-p'+part+'.json');for(const g of gs)for(const q of g.items){const m=all.flatMap(a=>a.items).find(a=>a.stem[0]===q.stem[0]&&a.stem[1]===q.stem[1]&&a.opts.slice(1).every((v,i)=>v[0]===q.opts[i+1][0]));const c=changes[m?.number];if(!c)continue;changed=true;if(c.option)q.opts[0]=c.option;if(c.passage){g.en=g.en.replace(...c.passage);g.vi=g.vi.replace(...c.passageVi);}if(c.vi){q.ex=c.vi;q.eng=c.en;}}}
 if(changed)write(path,gs);
}
const ep=work+'/'+base+'-explanations-en.json',english=read(ep);for(const [n,c] of Object.entries(changes))if(c.en)english[Number(n)-1]=c.en;write(ep,english);
Object.assign(manifest,{revision:pack.revision,previous_revision:old,editorial_revision:{changed_questions:Object.keys(changes).map(Number),prior_review:archive+'/'+base+'.'+old+'.result.json'},independent_review:'pending',admin_sample_review:'pending',validation:{strict:true,errors:0,warnings:[...new Set(valid.warnings.map(w=>w.code))]},local_fingerprints:{unique_target_questions:target.size,other_question_objects_scanned:scanned,collisions:0}});write(manifestPath,manifest);
assert.deepEqual(read(manifest.blind_pack),blindPack(loadContent(discoverContent(['tests']),base)[0].item));
console.log(JSON.stringify({revision:pack.revision,valid,scanned,changed:Object.keys(changes),archive,manifestPath}));
