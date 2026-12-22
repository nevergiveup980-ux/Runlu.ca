// Pure timeline engine. No storage, network or audio side effects.
export function validateTimeline(input) {
 if(!Array.isArray(input)||input.length>5000)throw Error('Invalid timeline');
 let previous=0;
 return input.map((cue,i)=>{
  if(!cue||!Number.isFinite(cue.start)||!Number.isFinite(cue.end)||cue.start<previous||cue.end<=cue.start||cue.end>86400||typeof cue.text!=='string'||!cue.text.trim()||cue.text.length>2000)throw Error('Invalid cue '+i);
  previous=cue.end;
  const units=cue.units===undefined?[{text:cue.text,start:cue.start,end:cue.end}]:cue.units;
  if(!Array.isArray(units)||!units.length||units.length>2000)throw Error('Invalid units');
  let last=cue.start;
  const clean=units.map(u=>{
   if(!u||typeof u.text!=='string'||!u.text.length||!Number.isFinite(u.start)||!Number.isFinite(u.end)||u.start<last||u.end<=u.start||u.end>cue.end)throw Error('Invalid unit');
   last=u.end;return {text:u.text,start:u.start,end:u.end};
  });
  if(clean.map(u=>u.text).join('')!==cue.text)throw Error('Text mismatch');
  return {start:cue.start,end:cue.end,text:cue.text,units:clean};
 });
}
export function frameAt(timeline,time) {
 if(!Number.isFinite(time)||time<0)return null;
 let lo=0,hi=timeline.length-1;
 while(lo<=hi){
  const mid=(lo+hi)>>1,c=timeline[mid];
  if(time<c.start)hi=mid-1;
  else if(time>=c.end)lo=mid+1;
  else return {index:mid,text:c.text,units:c.units.map(u=>({text:u.text,progress:Math.max(0,Math.min(1,(time-u.start)/(u.end-u.start)))}))};
 }
 return null;
}
