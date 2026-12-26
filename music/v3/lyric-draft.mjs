import {lyricLines,buildEstimatedTimeline} from './lyric-calibration.mjs';
import {validateTimeline} from './lyric-timeline.mjs';

// Estimates from supplied text only. No voice recognition or network access.
export function draftLyricTimeline(text,duration,start=0,end=duration){
 const lines=lyricLines(text);
 if(!lines.length||!Number.isFinite(duration)||duration<=0||duration>86400||
    !Number.isFinite(start)||!Number.isFinite(end)||start<0||end>duration||end<=start||
    (end-start)/lines.length<0.1)throw Error('Invalid draft range');
 const weights=lines.map(line=>Math.max(1,Array.from(line.replace(/\s/gu,'')).length));
 const total=weights.reduce((a,b)=>a+b,0);let used=0;
 const marks=weights.map(w=>{const t=start+(end-start)*used/total;used+=w;return t;});
 return buildEstimatedTimeline(lines,marks,end);
}
function timestamp(ms){
 const h=Math.floor(ms/3600000),m=Math.floor(ms/60000)%60,s=Math.floor(ms/1000)%60;
 return [h,m,s].map(n=>String(n).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0');
}
// Line timing only; clip to song boundaries and bake in the calibrated offset.
export function exportLyricSrt(timeline,duration,offset=0){
 if(!Number.isFinite(duration)||duration<=0||duration>86400||!Number.isFinite(offset)||Math.abs(offset)>10)throw Error('Invalid export');
 const limit=Math.floor(duration*1000);
 const cues=validateTimeline(timeline).map(c=>({text:c.text,start:Math.max(0,Math.min(limit,Math.round((c.start+offset)*1000))),end:Math.max(0,Math.min(limit,Math.round((c.end+offset)*1000)))})).filter(c=>c.end>c.start);
 if(!cues.length)throw Error('Empty export');
 const output=cues.map((c,i)=>[i+1,timestamp(c.start)+' --> '+timestamp(c.end),c.text].join('\n')).join('\n\n')+'\n';
 if(output.length>250000)throw Error('Export too large');
 return output;
}
