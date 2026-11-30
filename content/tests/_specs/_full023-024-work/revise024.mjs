import fs from 'node:fs';
const dir='content/tests/_specs/_full023-024-work/';
const read=f=>JSON.parse(fs.readFileSync(dir+f,'utf8').replace(/^\uFEFF/,''));
const write=(f,d)=>fs.writeFileSync(dir+f,JSON.stringify(d,null,2)+'\n');
function edit(part,fn){let f='qe-full-024-p'+part+'.json';let a=read(f);fn(a);write(f,a)}
edit(5,a=>{let q=a.flatMap(g=>g.items).find(q=>q.number===113);q.opts[1]=['to submit','nộp (nguyên mẫu có to)'];});
edit(6,a=>{let g=a[2];g.en=g.en.replace('The fee includes a kit of sample materials, so participants do not need to bring -------(141)------- own supplies.','The fee includes individual kits of sample materials, each of -------(141)------- contains a sealant tube and an applicator.');g.vi=g.vi.replace('Phí gồm bộ vật liệu mẫu nên học viên không cần mang đồ riêng.','Phí gồm các bộ vật liệu mẫu riêng, mỗi bộ có một tuýp keo trám và một dụng cụ bôi.');let q=g.items[2];q.opts=[['which','mà'],['whom','người mà'],['them','chúng'],['whose','của']];q.eng='Each of which introduces a nonrestrictive relative clause referring to the kits.';q.ex='Each of which dẫn mệnh đề quan hệ không xác định chỉ các bộ vật liệu.';q.tag='relative-clause';});
edit(7,a=>{let q=a.flatMap(g=>g.items).find(q=>q.number===198); if(q && q.opts.some(o=>o[0]==='The residency room reservation')) q.opts[3]=['Use of the workshop equipment','Sử dụng thiết bị xưởng'];});
const a=Array.from({length:7},(_,i)=>read('qe-full-024-p'+(i+1)+'.json')).flatMap(gs=>gs.flatMap(g=>g.items.map(q=>q.eng)));write('qe-full-024-explanations-en.json',a);

