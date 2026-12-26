import {validateTimeline} from './lyric-timeline.mjs';
function stamp(raw){
 const parts=raw.replace(',','.').split(':').map(Number);
 if(parts.some(x=>!Number.isFinite(x)||x<0)||parts.at(-1)>=60||parts.length<2||parts.length>3||(parts.length===3&&parts[1]>=60))throw Error('Invalid timestamp');
 return parts.reduce((n,x)=>n*60+x,0);
}
function estimated(text,start,end){
 const tokens=text.match(/\p{Script=Han}|[^\p{Script=Han}\s]+|\s+/gu)||[];
 return tokens.map((text,i)=>({text,start:start+(end-start)*i/tokens.length,end:i===tokens.length-1?end:start+(end-start)*(i+1)/tokens.length}));
}
function lrc(text,duration){
 const rows=[];let exact=0;
 for(const line of text.split('\n')){
  const tags=[...line.matchAll(/\[(\d{1,3}:\d{2}(?:\.\d{1,3})?)\]/g)];
  if(!tags.length){if(line.trim()&&!/^\[[a-z]+:.*\]$/i.test(line.trim()))throw Error('Invalid LRC line');continue;}
  let rest=line.slice(tags.at(-1).index+tags.at(-1)[0].length);
  if(line.slice(0,tags[0].index).trim())throw Error('Invalid LRC prefix');
  const wordTags=[...rest.matchAll(/<(\d{1,3}:\d{2}(?:\.\d{1,3})?)>/g)];
  let units=null;
  if(wordTags.length){
   if(tags.length!==1||rest.slice(0,wordTags[0].index).trim())throw Error('Invalid word timing');
   units=wordTags.map((x,i)=>({start:stamp(x[1]),text:rest.slice(x.index+x[0].length,wordTags[i+1]?.index??rest.length)}));
   rest=units.map(x=>x.text).join('');
  }
  for(const tag of tags)rows.push({start:stamp(tag[1]),text:rest,units});
 }
 rows.sort((a,b)=>a.start-b.start);
 const cues=[];
 for(let i=0;i<rows.length;i++){
  const {start,text,units}=rows[i],end=rows[i+1]?.start??duration;
  if(start>duration||end>duration||end<=start){if(!text.trim()&&start===duration&&i===rows.length-1)continue;throw Error('Invalid line time');}
  if(!text.trim())continue;
  if(units){
   const timed=units.map((u,j)=>({text:u.text,start:u.start,end:units[j+1]?.start??end})).filter(u=>u.text.length);
   if(!timed.length)throw Error('Invalid timed words');
   cues.push({start,end,text,units:timed});exact++;
  }else cues.push({start,end,text,units:estimated(text,start,end)});
 }
 return {timeline:validateTimeline(cues),exact};
}
function srt(text,duration){
 const cues=[];
 for(const block of text.trim().split(/\n\s*\n/)){
  const lines=block.split('\n');if(/^\d+$/.test(lines[0].trim()))lines.shift();
  const match=lines.shift()?.match(/^\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{3})\s*-->\s*(\d{1,2}:\d{2}:\d{2}[,.]\d{3})\s*$/);
  if(!match)throw Error('Invalid SRT timing');
  const start=stamp(match[1]),end=stamp(match[2]),body=lines.join('\n').trim();
  if(end>duration||!body)throw Error('Invalid SRT cue');
  cues.push({start,end,text:body,units:estimated(body,start,end)});
 }
 return {timeline:validateTimeline(cues),exact:0};
}
export function parseTimedLyrics(text,duration){
 if(typeof text!=='string'||text.length>250000||!Number.isFinite(duration)||duration<=0||duration>86400)throw Error('Invalid lyrics or song');
 text=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 const result=text.includes('-->')?srt(text,duration):lrc(text,duration);
 if(!result.timeline.length)throw Error('No timed lyrics');
 return result;
}
export function shiftLyricOffset(value,delta){
 if(!Number.isFinite(value)||!Number.isFinite(delta))return 0;
 return Math.max(-10,Math.min(10,Math.round((value+delta)*100)/100));
}
