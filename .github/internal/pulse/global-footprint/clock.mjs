import {validDate} from './data.mjs';
const HOUR=3600000, CALGARY='America/Edmonton';
// Alberta has stayed at UTC−06:00 since 2026-11-01. Pin the effective offset
// so older Mac/edge tzdata cannot split the same reporting day differently.
const ABT_START='2026-11-01';
const abtFrom=Date.parse(ABT_START)+6*HOUR;
const dateFmt=new Intl.DateTimeFormat('en-CA',{timeZone:CALGARY,year:'numeric',month:'2-digit',day:'2-digit'});
export function calgaryDate(date){
 const ms=+date;
 if(!Number.isFinite(ms))throw Error('Invalid report time');
 if(ms>=abtFrom)return new Date(ms-6*HOUR).toISOString().slice(0,10);
 const d=Object.fromEntries(dateFmt.formatToParts(new Date(ms)).map(({type,value})=>[type,value]));
 return d.year+'-'+d.month+'-'+d.day;
}
const clockFmt=new Intl.DateTimeFormat('en-CA',{timeZone:CALGARY,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const parts=(ms)=>Object.fromEntries(clockFmt.formatToParts(new Date(ms)).map(x=>[x.type,x.value]));
export function calgaryMidnight(date){
 if(!validDate(date))throw Error('Invalid Calgary date');
 const target=Date.parse(date);
 if(date>=ABT_START)return new Date(target+6*HOUR);
 let ms=target;
 for(let i=0;i<3;i++){
   const {year,month,day,hour,minute,second}=parts(ms);
   const offset=Date.UTC(+year,+month-1,+day,+hour,+minute,+second)-target;
   if(!offset)return new Date(ms);
   ms-=offset;
 }
 throw Error('Calgary midnight unresolved');
}
