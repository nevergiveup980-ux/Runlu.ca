/* RUNLU KNOWLEDGE RK-0018 — original calculation and decision helpers */
export function attentionCost(n,m,d,p){
 for(const [x,max] of [[n,50],[m,20],[d,365],[p,100]]) if(!Number.isFinite(x)||x<0||x>max) throw new RangeError('Invalid input');
 const daily=n*m, annual=daily*d/60, saved=annual*p/100;
 return {daily,annual,saved,remaining:annual-saved,beforeWidth:annual===0?0:100,afterWidth:annual===0?0:100-p};
}
export function informationDecision(value,cost){
 if(![value,cost].every(x=>Number.isInteger(x)&&x>=1&&x<=5))throw new RangeError('Invalid score');
 const band=x=>x<3?0:x===3?1:2;
 return [['moderate','limit','reduce'],['select','context','caution'],['prioritize','arrange','schedule']][band(value)][band(cost)];
}
export const journalKey='runlu.knowledge.rk0018.journal.v1';
export const fields=['goal','interrupt','count','result','rest','next'];
export function emptyJournal(){return Array.from({length:7},()=>({...Object.fromEntries(fields.map(k=>[k,''])),done:false}));}
export function loadJournal(storage){try{const a=JSON.parse(storage.getItem(journalKey));if(!Array.isArray(a)||a.length!==7)return emptyJournal();return a.map(x=>({...Object.fromEntries(fields.map(k=>[k,typeof x?.[k]==='string'?x[k]:''])),done:x?.done===true}));}catch{return emptyJournal();}}
export function saveJournal(storage,records){try{storage.setItem(journalKey,JSON.stringify(records));return true;}catch{return false;}}
export function clearJournal(storage){try{storage.removeItem(journalKey);return true;}catch{return false;}}
