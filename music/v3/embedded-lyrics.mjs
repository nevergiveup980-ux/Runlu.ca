// Bounded read-only ID3v2.3/v2.4 lyrics reader. Unsupported tag variants are never treated as recognized speech.
const MAX_TAG=2*1024*1024, MAX_TEXT=100000;
const latin=new TextDecoder('iso-8859-1'),utf8=new TextDecoder('utf-8',{fatal:true});
const synchsafe=(a,o)=>{let n=0;for(let i=0;i<4;i++){const b=a[o+i];if(b===undefined||b>127)throw Error('Invalid ID3 size');n=n*128+b;}return n;};
const uint=(a,o)=>a[o]*16777216+a[o+1]*65536+a[o+2]*256+a[o+3];
function splitString(a,start,encoding){
 const step=encoding===1||encoding===2?2:1;
 for(let i=start;i+step<=a.length;i+=step)if(a[i]===0&&(step===1||a[i+1]===0))return [a.subarray(start,i),i+step];
 throw Error('Missing ID3 terminator');
}
function decoder(encoding,data){
 if(encoding===0)return latin;
 if(encoding===3)return utf8;
 if(encoding===2)return new TextDecoder('utf-16be',{fatal:true});
 if(encoding===1){
  if(data[0]===0xfe&&data[1]===0xff)return new TextDecoder('utf-16be',{fatal:true});
  if(data[0]===0xff&&data[1]===0xfe)return new TextDecoder('utf-16le',{fatal:true});
 }
 throw Error('Unsupported ID3 encoding');
}
function decode(d,data){return d.decode(data).replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');}
function plainFrame(a){
 if(a.length<5)throw Error('Invalid USLT');
 const encoding=a[0], [desc,pos]=splitString(a,4,encoding);
 const body=a.subarray(pos);
 let d;try{d=decoder(encoding,body);}catch{d=decoder(encoding,desc);}
 const text=decode(d,body).replace(/\0+$/g,'').trim();
 if(text.length>MAX_TEXT||text.includes('\0'))throw Error('Invalid lyric text');
 return text?{kind:/^\s*\[\d{1,3}:\d{2}/m.test(text)?'lrc':'plain',text}:null;
}
function timedFrame(a){
 if(a.length<8||a[4]!==2||a[5]!==1)return null; // milliseconds and lyric content only
 const encoding=a[0], [desc,start]=splitString(a,6,encoding);
 let pos=start, d=null, entries=[],length=0,previous=-1;
 if(encoding!==1)d=decoder(encoding,desc);
 else if(desc.length>=2)try{d=decoder(encoding,desc);}catch{}
 while(pos<a.length){
  const [raw,next]=splitString(a,pos,encoding);
  if(next+4>a.length)throw Error('Truncated SYLT timestamp');
  if(encoding===1&&raw.length>=2&&((raw[0]===255&&raw[1]===254)||(raw[0]===254&&raw[1]===255)))d=decoder(encoding,raw);
  if(!d)throw Error('Missing UTF-16 byte order');
  const text=decode(d,raw).trim(),ms=uint(a,next);pos=next+4;
  if(ms<previous||ms>86400000||text.includes('\0'))throw Error('Invalid SYLT timing');
  previous=ms;
  if(!text)continue;
  length+=text.length;if(length>MAX_TEXT||entries.length>=5000)throw Error('Too many lyrics');
  if(entries.at(-1)?.ms===ms)entries.at(-1).text+=' '+text;
  else entries.push({ms,text});
 }
 return entries.length?{kind:'sylt',entries}:null;
}
export const readEmbeddedLyrics=async(blob)=>{
 try{
  const h=new Uint8Array(await blob.slice(0,10).arrayBuffer());
  if(h.length<10||latin.decode(h.subarray(0,3))!=='ID3')return {kind:'none'};
  const version=h[3],size=synchsafe(h,6);
  // Unsynchronisation, extended tags, compression and non-v2.3/4 are intentionally unsupported.
  if(![3,4].includes(version)||h[5]!==0||size>MAX_TAG)return {kind:'unsupported'};
  if(size+10>blob.size)return {kind:'invalid'};
  const a=new Uint8Array(await blob.slice(10,10+size).arrayBuffer());
  let plain=null,timed=null,unsupported=false,invalid=false;
  for(let o=0;o+10<=a.length;){
   if(a[o]===0)break;
   const id=latin.decode(a.subarray(o,o+4));
   if(!/^[A-Z0-9]{4}$/.test(id))return {kind:'invalid'};
   const n=version===4?synchsafe(a,o+4):uint(a,o+4);
   if(n>a.length-o-10)return {kind:'invalid'};
   if(id==='USLT'||id==='SYLT'){
    if(a[o+9]!==0)unsupported=true;
    else try{
     const candidate=id==='USLT'?plainFrame(a.subarray(o+10,o+10+n)):timedFrame(a.subarray(o+10,o+10+n));
     if(candidate?.kind==='sylt')timed??=candidate;
     else if(candidate?.kind==='lrc')timed??=candidate;
     else if(candidate)plain??=candidate;
     else unsupported=true;
    }catch{invalid=true;}
   }
   o+=10+n;
  }
  return timed??plain??{kind:invalid?'invalid':unsupported?'unsupported':'none'};
 }catch{return {kind:'invalid'};}
}
function stamp(ms){return [Math.floor(ms/3600000),Math.floor(ms/60000)%60,Math.floor(ms/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+','+String(ms%1000).padStart(3,'0');}
// SYLT supplies fragment starts only. Use subsequent starts/song end as display boundaries.
export function embeddedSrt(entries,duration){
 if(!Number.isFinite(duration)||duration<=0||duration>86400||!entries.length)throw Error('Invalid song');
 const limit=Math.floor(duration*1000);
 return entries.map((c,i)=>{
  const end=entries[i+1]?.ms??limit;
  if(c.ms<0||end<=c.ms||end>limit||!c.text.trim())throw Error('Invalid SYLT cue');
  return [i+1,stamp(c.ms)+' --> '+stamp(end),c.text.replace(/\n\s*\n/g,'\n')].join('\n');
 }).join('\n\n');
}
