import fs from 'node:fs';
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {discoverContent,loadContent} from '../../../../scripts/qa/report.mjs';
import {blindPack} from '../../../../scripts/qa/review-tests.mjs';
import {questionFingerprint,validateContent} from '../../../../scripts/validate/validate-content.mjs';
const base='qe-full-021',sd='content/tests/_specs',rd='content/_reviews',work=sd+'/_full021-022-work';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'')),write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2)+'\n');
const mp=sd+'/'+base+'.manifest.json',m=read(mp),old='078edfdf6b00a2b0ad4a0abe835db49159853a45e4fb989140a9f7161db464e3';
assert.equal(m.revision,old);assert.equal(blindPack(loadContent(discoverContent(['tests']),base)[0].item).revision,old);
const archive=rd+'/_archive';for(const ext of ['answers','result','blind']){assert.equal(read(rd+'/'+base+'.'+ext+'.json').revision,old);assert(!fs.existsSync(archive+'/'+base+'.'+old+'.'+ext+'.json'));}
const changes={
15:{prompt:['How much does a replacement badge cost?','Phí thay một thẻ là bao nhiêu?'],vi:'Câu trả lời nêu giá năm đô la cho mỗi thẻ thay thế.',en:'The reply states the price of five dollars per replacement badge.'},
48:{tr:["There'll be nine members, and two will join by video.","Nine members will attend in person, and two others will join by video."],tv:['Có chín thành viên tham dự trực tiếp và hai người tham gia qua video.','Chín thành viên sẽ dự trực tiếp và hai người khác tham gia qua video.'],vi:'Willow đủ chín người tại chỗ, có thiết bị video cho hai người tham gia từ xa và giá $65.',en:'Willow seats nine on-site attendees, provides video equipment for two remote attendees, and costs $65.'},
85:{tr:['The ticket system helps us avoid calling two applicants at the same time.','The ticket system lets us call applicants in numerical order, one at a time.'],tv:['Hệ thống vé giúp tránh gọi hai ứng viên cùng lúc.','Hệ thống vé giúp gọi ứng viên theo thứ tự số, mỗi lần một người.'],vi:'Vé đánh số xác định thứ tự gọi từng ứng viên phỏng vấn.',en:'The numbered tickets establish the order in which applicants are called for interviews.'},
118:{opts:{C:['Despite','bất chấp']},vi:'Although đứng trước mệnh đề đầy đủ chỉ sự nhượng bộ; Despite cần danh từ hoặc danh động từ.',en:'Although introduces a full concessive clause; Despite requires a noun phrase or gerund.'},
130:{stem:['The retailer has ------- the remaining winter jackets by 30 percent to clear its stock.','Nhà bán lẻ đã giảm giá áo khoác mùa đông còn lại 30% để giải phóng hàng tồn.'],opts:{A:['displayed','trưng bày'],C:['inspected','kiểm tra'],D:['reserved','đặt trước']},vi:'Discounted by 30 percent nghĩa là giảm giá 30%.',en:'Discounted by 30 percent means the price was reduced by 30 percent.'},
134:{opts:{B:['readies','chuẩn bị']},vi:'Ready là tính từ chỉ trạng thái sau is; các dạng còn lại không phù hợp.',en:'Ready is the adjective describing a state after is; the other forms do not fit.'},
167:{stem:['What can visitors do if a replacement part is required?','Khách có thể làm gì nếu cần linh kiện thay thế?'],vi:'Đoạn văn cho phép đặt lịch hẹn sau nếu cần linh kiện thay thế.',en:'The passage explicitly permits booking a later session if a replacement part is required.'}
};
const shards=m.shards.map(read),replace=(s,pair)=>{assert(s.includes(pair[0]),pair[0]);return s.replace(...pair)};
for(const t of shards)for(const g of t.groups)for(const q of g.questions){const c=changes[q.number];if(!c)continue;const lines=q.translation.split('\n');
if(c.prompt){g.transcript=g.transcript.replace(/^Q: [^\n]+/,'Q: '+c.prompt[0]);g.transcript_vi=g.transcript_vi.replace(/^Q: [^\n]+/,'Q: '+c.prompt[1]);lines[0]=c.prompt[1];}
if(c.tr){g.transcript=replace(g.transcript,c.tr);g.transcript_vi=replace(g.transcript_vi,c.tv);}
if(c.stem){q.question_text=c.stem[0];lines[0]=c.stem[1];}
for(const [key,[en,vi]] of Object.entries(c.opts??{})){const o=q.options.find(x=>x.key===key);o.text=en;const i=lines.findIndex(l=>l.startsWith('('+key+') '));assert(i>=0);lines[i]='('+key+') '+vi;}
q.translation=lines.join('\n');q.explanation='VI: '+c.vi+'\nEN: '+c.en;}
const target=new Map();for(const t of shards)for(const g of t.groups)for(const q of g.questions){const f=questionFingerprint(q);assert(!target.has(f));target.set(f,q.number);}assert.equal(target.size,200);
let scanned=0;const collisions=[];function walk(x,p){if(!x||typeof x!=='object')return;if(Array.isArray(x.options)&&('question_text'in x||'correct_answer'in x)){scanned++;const f=questionFingerprint(x);if(target.has(f))collisions.push({target:target.get(f),path:p,number:x.number});}for(const v of Object.values(x))walk(v,p);}
for(const p of discoverContent())if(!m.shards.some(t=>resolve(t)===resolve(p)))walk(read(p),p);assert.deepEqual(collisions,[]);
const originals=m.shards.map(p=>fs.readFileSync(p));let valid;
try{m.shards.forEach((p,i)=>write(p,shards[i]));valid=await validateContent(m.shards,{strict:true});assert.equal(valid.errors.length,0,JSON.stringify(valid));}catch(e){m.shards.forEach((p,i)=>fs.writeFileSync(p,originals[i]));throw e;}
const pack=blindPack(loadContent(discoverContent(['tests']),base)[0].item);assert.notEqual(pack.revision,old);
fs.mkdirSync(archive,{recursive:true});for(const ext of ['answers','result','blind']){const p=rd+'/'+base+'.'+ext+'.json',a=archive+'/'+base+'.'+old+'.'+ext+'.json';fs.copyFileSync(p,a,fs.constants.COPYFILE_EXCL);fs.unlinkSync(p);}
write(m.blind_pack,pack);assert.deepEqual(read(m.blind_pack),JSON.parse(JSON.stringify(pack)));
const nums=Object.keys(changes).map(Number);
for(let i=0;i<m.specs.length;i++){const p=m.specs[i],x=read(p);x.revision=pack.revision;x.editorial_revision={previous_revision:old,changed_questions:nums,review:'pending'};const groups=shards[i].groups;assert.equal(groups.length,x.groups.length);x.groups.forEach((s,j)=>{const g=groups[j];s.context=(g.image_description??g.passage??g.transcript??g.questions[0].question_text).split('\n')[0]});write(p,x);}
const all=shards.flatMap(t=>t.groups).flatMap(g=>g.questions);
for(const part of [2,3,4,5,6,7]){const p=work+'/'+base+'-p'+part+'.json',gs=read(p);for(const g of gs)for(const q of g.items){const c=changes[q.number];if(!c)continue;const final=all.find(x=>x.number===q.number);
if(c.prompt){g.prompt=c.prompt;q.stem[1]=c.prompt[1];}
if(c.tr){g.en=replace(g.en,c.tr);g.vi=replace(g.vi,c.tv);}
if(c.stem)q.stem=c.stem;
for(const [key,opt] of Object.entries(c.opts??{})){const original=JSON.parse(originals[part<=4?0:1]).groups.flatMap(g=>g.questions).find(x=>x.number===q.number).options.find(x=>x.key===key).text;const idx=q.opts.findIndex(x=>x[0]===original);assert(idx>=0);q.opts[idx]=opt;}
q.ex=c.vi;q.eng=c.en;
}write(p,gs);
let offset=0;for(const name of fs.readdirSync(work).filter(n=>new RegExp('^'+base+'-p'+part+'-chunk[0-9]+[.]json$').test(n)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true}))){const cp=work+'/'+name,count=read(cp).length,subset=structuredClone(gs.slice(offset,offset+count));for(const g of subset)for(const q of g.items)delete q.number;write(cp,subset);offset+=count;}}
const ep=work+'/'+base+'-explanations-en.json',english=read(ep);for(const [n,c] of Object.entries(changes))english[Number(n)-1]=c.en;write(ep,english);
Object.assign(m,{revision:pack.revision,previous_revision:old,editorial_revision:{changed_questions:nums,prior_review:archive+'/'+base+'.'+old+'.result.json'},independent_review:'pending',admin_sample_review:'pending',validation:{strict:true,errors:0,warnings:[...new Set(valid.warnings.map(w=>w.code))]},local_fingerprints:{unique_target_questions:target.size,other_question_objects_scanned:scanned,collisions:0}});write(mp,m);console.log(JSON.stringify({revision:pack.revision,errors:valid.errors,warnings:m.validation.warnings,scanned,changed:nums,archive,manifest:mp}));

