import fs from 'node:fs';
import assert from 'node:assert/strict';
const dir='content/tests/_specs/_full023-024-work';
const split=s=>{const a=s.split('~');assert.equal(a.length,2,s);return a};
const instructions={1:'Choose the statement that best describes the photograph.',2:'Choose the best response.',3:'Listen and answer the three questions.',4:'Listen and answer the three questions.',5:'Choose the word or phrase that best completes the sentence.',6:'Choose the best word, phrase, or sentence for each blank.',7:'Read the text or texts and choose the best answer.'};
const starts={1:1,2:7,3:32,4:71,5:101,6:131,7:147};
const counts={1:6,2:25,3:39,4:30,5:30,6:16,7:54};
export function item(stem,opts,ex,tag='detail'){return {stem:split(stem),opts:opts.split('|').map(split),ex,tag};}
export function photo(scene,opts,ex){return {scene,items:[item('~Chọn mô tả đúng nhất.',opts,ex,'photo-description')]};}
export function response(stem,opts,ex){return {prompt:split(stem),items:[item('~'+split(stem)[1],opts,ex,'question-response')]};}
export function context(en,vi,items,graphic){return {en,vi,items,graphic};}
export function save(id,part,groups){
 const total=groups.reduce((a,g)=>a+g.items.length,0);assert.equal(total,counts[part]);let n=starts[part];
 for(const g of groups)for(const q of g.items){assert.equal(q.opts.length,part===2?3:4);assert(q.ex);q.number=n++;}
 const path=dir+'/qe-full-'+id+'-p'+part+'.json';assert(!fs.existsSync(path),'checkpoint already exists '+path);fs.writeFileSync(path,JSON.stringify(groups,null,2)+'\n');console.log(path,total);
}
export function chunk(id,part,seq,groups){const p=dir+'/qe-full-'+id+'-p'+part+'-chunk'+seq+'.json';assert(!fs.existsSync(p));fs.writeFileSync(p,JSON.stringify(groups,null,2)+'\n');console.log(p,groups.reduce((a,g)=>a+g.items.length,0));}


