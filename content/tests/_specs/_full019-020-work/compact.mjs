import {item,context} from './helpers.mjs';
export const Q=(row)=>{const [stem,a,b,c,d,reason,tag='detail']=row.split('||');const [en,vi]=reason.split('~');return {...item(stem,[a,b,c,d].join('|'),vi,tag),eng:en};};
export const G=(en,vi,rows,graphic)=>context(en,vi,rows.trim().split('\n').map(Q),graphic);
