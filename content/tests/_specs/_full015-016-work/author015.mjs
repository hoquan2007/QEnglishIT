import fs from 'node:fs';
import {item,photo,response,context,chunk,save} from './helpers.mjs';
const dir='content/tests/_specs/_full015-016-work';
export const q=(stem,opts,vi,en,tag='detail')=>({...item(stem,opts,vi,tag),eng:en});
export const p=(scene,opts,vi,en)=>{const g=photo(scene,opts,vi);g.items[0].eng=en;return g};
export const r=(stem,opts,vi,en)=>{const g=response(stem,opts,vi);g.items[0].eng=en;return g};
export const c=context;
export const s=(part,groups)=>save('015',part,groups);
export const k=(part,seq,groups)=>chunk('015',part,seq,groups);
export function combine(part){s(part,fs.readdirSync(dir).filter(f=>new RegExp('^qe-full-015-p'+part+'-chunk[0-9]+[.]json$').test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).flatMap(f=>JSON.parse(fs.readFileSync(dir+'/'+f,'utf8'))))}
export function english(){const a=Array.from({length:7},(_,i)=>JSON.parse(fs.readFileSync(dir+'/qe-full-015-p'+(i+1)+'.json','utf8'))).flatMap(gs=>gs.flatMap(g=>g.items.map(q=>q.eng)));if(a.length!==200||a.some(x=>!x||x.length<11))throw Error('Missing English explanations');fs.writeFileSync(dir+'/qe-full-015-explanations-en.json',JSON.stringify(a,null,2),{flag:'wx'});}
