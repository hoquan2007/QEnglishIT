import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir='content/tests/_specs/_full021-022-work';
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const write=(p,x)=>fs.writeFileSync(p,JSON.stringify(x,null,2)+'\n');
for(const name of ['qe-full-022-p4.json','qe-full-022-p4-chunk1.json','qe-full-022-p4-chunk2.json']){const p=dir+'/'+name;const gs=read(p);for(const g of gs){assert(!g.en.startsWith('N:'));g.en='N: '+g.en;g.vi='N: '+g.vi;}write(p,gs);}
for(const name of ['qe-full-022-p3.json','qe-full-022-p3-chunk1.json']){const p=dir+'/'+name;const gs=read(p);const q=gs.flatMap(g=>g.items).find(q=>q.opts.some(o=>o[0]==='Route Depot'));assert(q);q.opts=q.opts.map(o=>o[0]==='Route Depot'?['None of the listed routes','Không tuyến nào trong bảng']:o);write(p,gs);}
for(const part of ['listening','reading']){const p='content/tests/toeic_full/qe-full-022-'+part+'.json';const x=read(p);assert.equal(x.slug,'qe-full-022');assert.equal(x.groups.reduce((n,g)=>n+g.questions.length,0),100);const dest=dir+'/qe-full-022-'+part+'.failed-validation.json';assert(!fs.existsSync(dest));fs.renameSync(p,dest);}
