import {validateTimeline} from './lyric-timeline.mjs';
export function lyricLines(text){
 if(typeof text!=='string'||text.length>100000)throw Error('Invalid lyrics');
 const lines=text.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(lines.length>5000||lines.some(s=>s.length>2000))throw Error('Too many or long lines');
 return lines;
}
export function markLine(marks,index,time,duration){
 if(!Array.isArray(marks)||!Number.isInteger(index)||index<0||index>=marks.length||!Number.isFinite(time)||!Number.isFinite(duration)||time<0||time>=duration)throw Error('Invalid mark');
 const next=marks.slice();next[index]=time;
 let previous=-1;
 for(const value of next){if(value===null)continue;if(!Number.isFinite(value)||value<=previous||value<0||value>=duration)throw Error('Marks must increase');previous=value;}
 return next;
}
export function buildEstimatedTimeline(lines,marks,end){
 if(!Array.isArray(lines)||!Array.isArray(marks)||lines.length!==marks.length||!Number.isFinite(end)||end>86400||marks.some(v=>!Number.isFinite(v)))throw Error('Complete all marks first');
 return validateTimeline(lines.map((text,i)=>{
  const start=marks[i],stop=marks[i+1]??end;
  if(typeof text!=='string'||stop<=start)throw Error('Invalid line timing');
  const tokens=text.match(/\p{Script=Han}|[^\p{Script=Han}\s]+|\s+/gu)||[];
  const units=tokens.map((token,j)=>({text:token,start:start+(stop-start)*j/tokens.length,end:j===tokens.length-1?stop:start+(stop-start)*(j+1)/tokens.length}));
  return {text,start,end:stop,units};
 }));
}
