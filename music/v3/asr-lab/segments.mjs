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
