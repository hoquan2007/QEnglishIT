import fs from 'node:fs';
import {item,photo,response,context,save,chunk} from './helpers.mjs';
const dir='content/tests/_specs/_full023-024-work';
export function Q(row){
 const [stem,a,b,c,d,reason,tag='detail']=row.split('||');
 const [en,vi]=reason.split('~');
 return {...item(stem,[a,b,c,d].join('|'),vi,tag),eng:en};
}
export function G(en,vi,rows,graphic){return context(en,vi,rows.trim().split('\n').map(Q),graphic);}
export function P(row){const [scene,a,b,c,d,reason]=row.split('||');const [en,vi]=reason.split('~');const g=photo(scene,[a,b,c,d].join('|'),vi);g.items[0].eng=en;return g;}
export function R(row){const [stem,a,b,c,reason]=row.split('||');const [en,vi]=reason.split('~');const g=response(stem,[a,b,c].join('|'),vi);g.items[0].eng=en;return g;}
export function S(id,part,rows,fn){save(id,part,rows.trim().split('\n').map(fn));}
export function C(id,part,seq,groups){chunk(id,part,seq,groups);}
export function combine(id,part){save(id,part,fs.readdirSync(dir).filter(f=>new RegExp('^qe-full-'+id+'-p'+part+'-chunk[0-9]+[.]json$').test(f)).sort((a,b)=>a.localeCompare(b,undefined,{numeric:true})).flatMap(f=>JSON.parse(fs.readFileSync(dir+'/'+f,'utf8'))));}
export function english(id){const a=Array.from({length:7},(_,i)=>JSON.parse(fs.readFileSync(dir+'/qe-full-'+id+'-p'+(i+1)+'.json','utf8'))).flatMap(gs=>gs.flatMap(g=>g.items.map(q=>q.eng)));if(a.length!==200||a.some(x=>!x||x.length<11))throw Error('Missing English explanations');fs.writeFileSync(dir+'/qe-full-'+id+'-explanations-en.json',JSON.stringify(a,null,2),{flag:'wx'});}

