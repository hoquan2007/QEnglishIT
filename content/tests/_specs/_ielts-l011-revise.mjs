import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
const s='qe-ielts-l-011', root='content/tests/_specs/', prefix='content/_reviews/'+s, files=[`content/tests/ielts/${s}.json`,root+s+'.json',prefix+'.blind.json',prefix+'.blind-answers.json',prefix+'.result.json',...['p12.json','p3.json','p4.json','build.mjs'].map(x=>root+'_ielts-l011-'+x)];
const rev=JSON.parse(fs.readFileSync(prefix+'.blind.json')).revision;
const archive='content/_reviews/_archive/'+s+'/'+rev;
const sha=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex');
if(fs.existsSync(archive))throw Error('Archive already exists');
const records=files.map(p=>({path:p,sha256:sha(p)}));
for(const p of files){const dst=path.join(archive,p);fs.mkdirSync(path.dirname(dst),{recursive:true});fs.copyFileSync(p,dst,fs.constants.COPYFILE_EXCL);if(sha(dst)!==sha(p))throw Error('Archive mismatch '+p);}
fs.writeFileSync(archive+'/archive-manifest.json',JSON.stringify({revision:rev,files:records},null,2)+'\n');
const p=root+'_ielts-l011-p12.json';const j=JSON.parse(fs.readFileSync(p));const q=j.p2.mcq[4];if(q[2]!=='A'||q[3][0][0]!=='Notify the nursery before cancelling.')throw Error('Unexpected Q15');
q[3][0]=['Notify the nursery in advance if plans change.','Báo trước cho vườn ươm nếu kế hoạch thay đổi.'];q[4]='Volunteers should cancel in advance if their plans change, so the nursery can plan tasks.';q[5]='Tình nguyện viên cần báo hủy ca trước nếu kế hoạch thay đổi để vườn ươm có thể sắp xếp công việc.';
try{fs.writeFileSync(p,JSON.stringify(j,null,2)+'\n');for(const f of files.slice(0,5))fs.unlinkSync(f);execFileSync(process.execPath,[root+'_ielts-l011-build.mjs'],{stdio:'inherit'});execFileSync(process.execPath,['scripts/validate/validate-content.mjs','--strict','--report','content/_reports/'+s+'-strict-validation.md',files[0]],{stdio:'inherit'});}catch(e){for(const f of files)fs.copyFileSync(path.join(archive,f),f);throw e;}
