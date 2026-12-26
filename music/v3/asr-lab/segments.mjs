// Model timestamps only. No fabricated times, no lyric lookup.
const stamp=ms=>[Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(n=>String(n).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0');
export function asrSrt(chunks,offset,duration){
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
 return cues.map(([a,b,t],i)=>[i+1,stamp(a)+' --> '+stamp(b),t].join('\n')).join('\n\n')+'\n';
}
