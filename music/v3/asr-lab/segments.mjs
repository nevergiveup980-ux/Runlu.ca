// Model timestamps only. No fabricated times, no lyric lookup.
const stamp=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0');
export function asrCues(chunks,offset,duration){
 if(!Array.isArray(chunks)||!chunks.length||chunks.length>2000||!Number.isFinite(offset)||offset<0||!Number.isFinite(duration)||duration<=0||duration>20.1)throw Error('No valid time segments');
 let previous=0; const cues=[];
 for(const c of chunks){
  const a=c.timestamp?.[0],b=c.timestamp?.[1],text=typeof c.text==='string'?c.text.trim():'';
  if(!text)continue;
  if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b<=a||b>duration+.5||a<previous-.05||text.length>2000)throw Error('Invalid or incomplete model timestamps');
  const start=Math.max(previous,a),end=Math.min(b,duration);
  if(end<=start)throw Error('No valid interval');previous=end;
  const x=Math.round((start+offset)*1000),y=Math.floor((end+offset)*1000);
  if(y<=x)throw Error('No valid interval');
  cues.push([x,y,text.replace(/\n\s*\n/g,'\n')]);
 }
 if(!cues.length)throw Error('No valid time segments');
 return cues;
}

export function cuesSrt(cues){
 let previous=0;
 for(const [a,b,t] of cues){
  if(!Number.isInteger(a)||!Number.isInteger(b)||a<previous||b<=a||typeof t!=='string'||!t.trim())throw Error('Invalid timeline');
  previous=b;
 }
 return cues.length?cues.map(([a,b,t],i)=>[i+1,stamp(a)+' --> '+stamp(b),t].join('\n')).join('\n\n')+'\n':'';
}
export function asrSrt(chunks,offset,duration){return cuesSrt(asrCues(chunks,offset,duration));}
// Equal sample boundaries; no overlap, no lost tail, no fabricated timings.
export function planWindows(total){
 if(!Number.isSafeInteger(total)||total<1600||total>9600000)throw Error('Invalid song length');
 const count=Math.ceil(total/320000);
 return Array.from({length:count},(_,i)=>{
  const start=Math.floor(i*total/count),end=Math.floor((i+1)*total/count);
  return {start,n:end-start};
 });
}

// Strict SRT import: only accept sane, ordered, non-overlapping ranges.
export function parseSrt(input){
 if(typeof input!=='string'||input.length>1024*1024)throw Error('Draft too large');
 const normalized=input.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trim();
 if(!normalized)throw Error('Empty draft');
 const ms=s=>{
  const m=/^(\d{2}):([0-5]\d):([0-5]\d),(\d{3})$/.exec(s);
  if(!m)throw Error('Invalid timestamp');
  return (+m[1]*3600 + +m[2]*60 + +m[3])*1000 + +m[4];
 };
 const result=normalized.split(/\n\s*\n/).map(block=>{
  const lines=block.split('\n'),m=/^(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})$/.exec(lines[1]||'');
  if(!/^\d+$/.test(lines[0])||!m||lines.length<3)throw Error('Invalid SRT cue');
  return [ms(m[1]),ms(m[2]),lines.slice(2).join('\n')];
 });
 if(result.length>2000)throw Error('Too many cues');
 cuesSrt(result);
 return result;
}
// Only whole windows with no meaningful cue intersection; no claim they contain vocals.
// 10 ms tolerance avoids tiny boundary rounding mismatches.
export function missingWindows(total,cues){
 if(cues.some(c=>c[1]>Math.ceil(total/16)+50))throw Error('Draft exceeds selected audio');
 return planWindows(total).map((w,i)=>({...w,index:i})).filter(w=>{
  const a=w.start/16,b=(w.start+w.n)/16;
  return !cues.some(([x,y])=>Math.min(y,b)-Math.max(x,a)>10);
 });
}
export function repairWindows(missing){
 return missing.flatMap(w=>{
  if(w.n<=160000)return [w];
  const n=Math.floor(w.n/2);
  return [{start:w.start,n,index:w.index},{start:w.start+n,n:w.n-n,index:w.index}];
 });
}
// Existing cues win. Never alter their timing or text.
export function mergeRepairCues(existing,added){
 const accepted=[];let rejected=0;
 for(const cue of added){
  if(existing.concat(accepted).some(c=>cue[0]<c[1]&&cue[1]>c[0]))rejected++;
  else accepted.push(cue);
 }
 const cues=existing.concat(accepted).sort((a,b)=>a[0]-b[0]);
 cuesSrt(cues);
 return {cues,added:accepted.length,rejected};
}

// Half-open cue intervals; a pause between cues is not singing.
export function activeCueIndex(cues,seconds){
 if(!Number.isFinite(seconds)||seconds<0)return -1;
 const t=seconds*1000;let lo=0,hi=cues.length-1;
 while(lo<=hi){const mid=(lo+hi)>>1,[a,b]=cues[mid];if(t<a)hi=mid-1;else if(t>=b)lo=mid+1;else return mid;}
 return -1;
}
// Text-only correction, preserving every original time interval.
export function correctCue(cues,index,text){
 if(!Number.isInteger(index)||index<0||index>=cues.length||typeof text!=='string')throw Error('Invalid correction');
 const t=text.replace(/\r\n?/g,'\n').trim().replace(/\n[ \t]*\n+/g,'\n');
 if(!t||t.length>2000)throw Error('Invalid lyric text');
 const out=cues.map((c,i)=>i===index?[c[0],c[1],t]:c.slice());
 parseSrt(cuesSrt(out));return out;
}

// Scan actual uncovered intervals, including gaps inside an otherwise recognized window.
export function lyricGaps(total,cues,minMs=2000){
 planWindows(total);cuesSrt(cues);
 const end=Math.floor(total/16);
 if(cues.some(c=>c[1]>end+50))throw Error('Draft exceeds selected audio');
 if(!Number.isInteger(minMs)||minMs<100)throw Error('Invalid gap threshold');
 const out=[];let pos=0;
 for(const [a,b] of cues.concat([[end,end]])){
  const stop=Math.min(a,end);
  if(stop-pos>=minMs)out.push({start:pos*16,n:(stop-pos)*16,index:out.length});
  pos=Math.max(pos,Math.min(b,end));
 }
 return out;
}
export function gapRepairPlan(gaps){
 return gaps.flatMap(g=>{
  const count=Math.ceil(g.n/160000);
  return Array.from({length:count},(_,i)=>{
   const a=Math.floor(i*g.n/count),b=Math.floor((i+1)*g.n/count);
   return {start:g.start+a,n:b-a,index:g.index};
  });
 });
}
// Explicit user timing only. Reject overlap/out-of-bounds; do not move neighboring cues.
export function editTimedCue(cues,index,start,end,text,totalMs){
 if(!Number.isInteger(index)||index < -1||index>=cues.length||
   !Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>totalMs||
   typeof text!=='string'||!text.trim()||text.length>2000)throw Error('Invalid lyric interval');
 const t=text.replace(/\r\n?/g,'\n').trim().replace(/\n[ \t]*\n+/g,'\n');
 const out=cues.filter((_,i)=>i!==index).map(c=>c.slice()).concat([[start,end,t]]).sort((a,b)=>a[0]-b[0]);
 parseSrt(cuesSrt(out));return out;
}

// Third pass: hear neighboring context without granting permission to rewrite it.
export function contextualGapPlan(total,cues){
 const gaps=lyricGaps(total,cues),pad=24000; // 1.5 seconds either side
 return gaps.flatMap(g=>{
  const count=Math.ceil(g.n/272000); // <=17 seconds target; <=20 seconds input
  return Array.from({length:count},(_,i)=>{
   const from=g.start+Math.floor(i*g.n/count),to=g.start+Math.floor((i+1)*g.n/count);
   const start=Math.max(0,from-pad),end=Math.min(total,to+pad);
   return {start,n:end-start,index:g.index,allowedStart:g.start/16,allowedEnd:(g.start+g.n)/16};
  });
 });
}
export function acceptContextCues(existing,added,window){
 const eligible=added.filter(c=>c[0]>=window.allowedStart&&c[1]<=window.allowedEnd);
 const m=mergeRepairCues(existing,eligible);
 return {...m,rejected:m.rejected+added.length-eligible.length};
}

// Quality pass: remove only punctuation/symbol-only cues; leave all text and timing intact.
export function splitNonLexical(cues){
 const kept=[],removed=[];
 for(const c of cues)(/[\p{L}\p{N}]/u.test(c[2])?kept:removed).push(c.slice());
 return {kept,removed};
}
// Speech-band enhancement, not vocal separation. Same sample count and timestamps.
export function presencePcm(input,rate=16000){
 if(!(input instanceof Float32Array)||rate!==16000)throw Error('Invalid PCM');
 const high=1-Math.exp(-2*Math.PI*180/rate),low=1-Math.exp(-2*Math.PI*3800/rate);
 const out=new Float32Array(input.length);let dc=0,band=0,peak=0;
 for(let i=0;i<input.length;i++){const x=input[i];dc+=high*(x-dc);band+=low*(x-dc-band);out[i]=band;peak=Math.max(peak,Math.abs(band));}
 const gain=peak?Math.min(2,.95/peak):1;
 for(let i=0;i<out.length;i++)out[i]*=gain;
 return out;
}
const comparable=t=>t.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
export function compareGapCandidates(existing,raw,enhanced,window){
 const eligible=cs=>splitNonLexical(cs).kept.filter(c=>c[0]>=window.allowedStart&&c[1]<=window.allowedEnd);
 const a=eligible(raw),b=eligible(enhanced);
 const matches=(x,y)=>comparable(x[2])===comparable(y[2])&&Math.abs(x[0]-y[0])<=1500&&Math.abs(x[1]-y[1])<=1500&&Math.min(x[1],y[1])-Math.max(x[0],y[0])>=.5*Math.min(x[1]-x[0],y[1]-y[0]);
 const agreed=a.filter(x=>{const ys=b.filter(y=>matches(x,y));return ys.length===1&&a.filter(z=>matches(z,ys[0])).length===1;});
 const m=mergeRepairCues(existing,agreed);
 const added=m.cues.filter(c=>!existing.some(x=>x[0]===c[0]&&x[1]===c[1]&&x[2]===c[2]));
 return {...m,accepted:added,raw:a,enhanced:b,unmatchedRaw:a.filter(x=>!added.some(c=>c===x)),unmatchedEnhanced:b.filter(y=>!added.some(x=>matches(x,y)))};
}
